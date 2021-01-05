/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
 'use strict'

 const SPI = require('pi-spi')
 const {transform} = require('./transformations')
 const { getFont } = require('./fonts')
 const { Registers } = require('./registers')
 
 const off = 0x00
 const on = 0x01

const scrollOptions = {
  speed: 100,
  loop: true,
  scrollIn: false,
  scrollIncrement: 1
}

 const defaults = {
   device: '/dev/spidev0.0',
   controllerCount: 1,
   flip: 'none',
   rotate: 0,
   font: 'sinclair',
   transform: transform,
   reverseDisplayOrdering: false
 }
 
 module.exports = class Max7219 {
   constructor (options = {}) {
     const config = Object.assign({}, defaults, options)
 
     this.spi = SPI.initialize(config.device)
     this.controllerCount = config.controllerCount
     this.buffer = new Buffer(config.controllerCount * 2)
     this.activeController = 0
     this.rotate = config.rotate
     this.flip = config.flip
     this.font = getFont(config.font)
     this.transform = config.transform
     this.reverseDisplayOrdering = config.reverseDisplayOrdering
   }
   
   setController (requested = 0) {
     if (requested < 0 || requested >= this.controllerCount) { 
       throw new Error(`Requested controller ${requested} is not configured.`)
     }
     this.activeController = requested
   }

   async displayTest (controller, enable) {
     if (undefined === enable) {
       enable = controller;
       for (controller = 0; controller < this.controllerCount; controller++) {
         this.setController(controller)
         await this.shiftOut(Registers.DisplayTest, enable ? on : off)
       }
     } else {
       this.setController(controller)
       await this.shiftOut(Registers.DisplayTest, enable ? on : off)
     }
   }
   
   async reset (controller) {
     const zeroArray = new Array(8).fill(0)
     if (undefined === controller) {
       for (controller = 0; controller < this.controllerCount; controller++) {
         this.setController(controller)
         await this.shiftOut(Registers.DecodeMode, 0)
         await this.shiftOut(Registers.ScanLimit, 7)
         await this.shiftOut(Registers.Shutdown, on)
         await this.displayTest(controller, false)
         await this.clear(controller)
       }
     } else {
       this.setController(controller)
       await this.shiftOut(Registers.DecodeMode, 0)
       await this.shiftOut(Registers.ScanLimit, 7)
       await this.shiftOut(Registers.Shutdown, on)
       await this.displayTest(controller, false)
       await this.clear(controller)
     }
   }
   
   async clear (controller) {
     const matrix = Max7219.emptyMatrix()
     if (undefined === controller) {
       for (controller = 0; controller < this.controllerCount; controller++) {
         this.setController(controller)
         await this.set(controller, matrix)
       }
     } else {
       this.setController(controller)
       await this.set(controller, matrix)
     }
   }
 
   async set (controller, matrix) {
     this.setController(controller)
     if (matrix.length !== 8) {
       throw new Error('Matrix height must be exactly 8')
     }

     return this.encodeMatrix(matrix)
   }
 
   async letter (controller, letter) {
    this.setController(controller)
    const matrix = Max7219.getMatrix(this.font, letter)
    return this.encodeMatrix(matrix)
   }

   async setIntensity (controller, brightness) {
     if (undefined === brightness) {
       brightness = controller;
       if (0 > brightness > 15) {
         throw new Error('Brightness must be between 0 and 15')
       }
       for (controller = 0; controller < this.controllerCount; controller++) {
         this.setController(controller)
         await this.shiftOut(Registers.Intensity, brightness)
       }
     } else {
       if (0 > brightness > 15) {
         throw new Error('Brightness must be between 0 and 15')
       }
       this.setController(controller)
       await this.shiftOut(Registers.Intensity, brightness)
     }
   }
   
   async display (text, start = 0, length = -1) {
     let lengthRequired = this.controllerCount;
     // skip past start characters if start > 0
     if (start > 0) text = text.substring(start);
     // ensure we don't have more characters than controllers.
     length = Math.max(lengthRequired, length);
     // ensure if text is too short we pad to lengthRequired.
     text = text.substring(0,length).padEnd(lengthRequired, ' ');

     const chars = text.split('');
     const rows = chars.reduce((out, letter) => {
         //out = out.concat(Max7219.charToMatrix(this.font[letter.charCodeAt(0)]).map(r => r.reverse())/*
         out = out.concat(Max7219.getMatrix(this.font, letter));
         return out;
     }, [])
     const matrixSize = 8;
     for (let ctrl = 0; ctrl < this.controllerCount; ctrl++) {
        let offset = ctrl * matrixSize;
        let matrix = rows.slice(offset, offset + matrixSize)
        if (matrix.length < matrixSize) {
          const oldSize = matrix.length;
          matrix.length = matrixSize;
          matrix.fill(new Array(8).fill(0, 0), oldSize);
        }
        await this.set(ctrl, matrix)
     }
   }

   async scroll (text, options) {
     const conf = { ...scrollOptions, ...options }
     let scrollIncrement = conf.scrollIncrement;
     if (scrollIncrement <= 0) {
       scrollIncrement = 1;
     }
     let scrollIn = conf.scrollIn;
     if (scrollIn) {
         // Left pad of spaces for controller count facilitates smooth scroll into display.
         text = text.padStart(text.length + this.controllerCount, ' ');
     }
     
     const chars = text.split('');
     const matrixSize = 8;
     do {
       const rows = chars.reduce((out, letter) => {
           out = out.concat(Max7219.getMatrix(this.font, letter));
           return out;
       }, [])
       
       const paddedCount = (rows.length + (matrixSize * this.controllerCount)) / scrollIncrement;
       
       for (let iteration = 0; iteration < paddedCount; iteration++) {
          for (let ctrl = 0; ctrl < this.controllerCount; ctrl++) {
              let offset = ctrl * matrixSize;
              let matrix = rows.slice(offset, offset + matrixSize)
              if (matrix.length < matrixSize) {
                const oldSize = matrix.length;
                matrix.length = matrixSize;
                matrix.fill(new Array(8).fill(0, 0), oldSize);
              }
              await this.set(ctrl, matrix)
          }
          let shiftCount = scrollIncrement;
          while (shiftCount--) {
            if (rows.length) {
              rows.shift()
            }
          }
          await new Promise(resolve => setTimeout(resolve, conf.speed))
       }
     } while (conf.loop);   
   }

   async shiftOut (firstByte, secondByte) {
     let instance = this;
     return new Promise((resolve,reject) => {
       for (let i = 0; i < instance.buffer.length; i += 2) {
         instance.buffer[i] = Registers.NoOp
         instance.buffer[i + 1] = 0x00
       }
       const selectedController = instance.activeController;
       // new code to support reversing display order if needed (rotation outside of 0 degrees may require you to change this.
       let  offset = (instance.reverseDisplayOrdering ?  selectedController : instance.controllerCount - 1 - selectedController) * 2;
       // original code
       //let  offset = selectedController * 2;
       instance.buffer[offset] = firstByte
       instance.buffer[offset + 1] = secondByte

       instance.spi.write(instance.buffer, err => {
         if (err) { reject(err) }
         resolve()
        })
     })
   }

   encodeMatrix (matrix) {
     matrix = this.transform(matrix, this.rotate, this.flip);

     const rows = matrix.map((row, i) => {
       if (row.length !== 8) {
         throw new Error('Matrix width must be exactly 8')
       }
       return this.shiftOut(Registers[ `Digit${i}` ], 
         // optimization - bit array is in LSB-MSB order so must reverse prior to join and parseInt.
         parseInt(row.join(''),2))
     })

     return Promise.all(rows)
   }

   static emptyMatrix () {
     return new Array(8).fill(new Array(8).fill(0))
   }

   static charToMatrix (char) {
     return char.map(row => {
       const bin = row.toString(2)
       return bin
         .padStart(8, '0')
         .split('')
         .map(i => parseInt(i))
      })
  }
  
  static getMatrix (font, letter) {
    const ascii = letter.charCodeAt(0)
    const char = font[ascii]
    return Max7219.charToMatrix(char)
  }

  static encodeByte (bits) {
     return bits.reduce((curr, next, i) => {
       return curr + (next << i)
     }, 0)
   }
 }
 