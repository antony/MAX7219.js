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
  scrollIn: false
}

 function setController (instance, requested = 0) {
   if (requested < 0 || requested >= instance.controllerCount) { 
     throw new Error(`Requested controller ${requested} is not configured.`)
   }
   instance.activeController = requested
 }
 
 async function shiftOut (instance, firstByte, secondByte) {
   return new Promise((resolve,reject) => {
     for (let i = 0; i < instance.buffer.length; i += 2) {
       instance.buffer[i] = Registers.NoOp
       instance.buffer[i + 1] = 0x00
     }
     const selectedController = instance.activeController;
     // new code to support reversing display order if needed (rotation outside of 0 degrees may require you to change this.
     let  offset = (instance.reverseDisplayOrdering ?  instance.controllerCount - 1 - selectedController : selectedController) * 2;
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
 
 function encodeByte (bits) {
   return bits.reduce((curr, next, i) => {
     // New Code - Using this line requires a flip of 'none' on 0 degree rotation by default and reversed display ordering. (New behavior but guarantees that decoded and encoded values are the same)
     return curr + (next << (7-i))
     // Original Code - Using this line requires a flip of 'vertical' on 0 degree rotation by default. (Original version behavior).
     //return curr + (next << i)
   }, 0)
 }

 function encodeMatrix (instance, matrix) {
  matrix = instance.transform(matrix, instance.rotate, instance.flip);

  const rows = matrix.map((row, i) => {
    if (row.length !== 8) {
      throw new Error('Matrix width must be exactly 8')
    }
    return shiftOut(instance, Registers[ `Digit${i}` ], encodeByte(row))
  })

  return Promise.all(rows)
 }

 function charToMatrix (char) {
  return char.map(row => {
   const bin = row.toString(2)
   return bin
     .padStart(8, '0')
     .split('')
     .map(i => parseInt(i))
  })
}

 function emptyMatrix () {
   return new Array(8).fill(new Array(8).fill(0))
 }

 function getMatrix (font, letter) {
   const ascii = letter.charCodeAt(0)
   const char = font[ascii]
   return charToMatrix(char)
 }

 const defaults = {
   device: '/dev/spidev0.0',
   controllerCount: 1,
   flip: 'none',
   rotate: 0,
   font: 'sinclair',
   transform:transform,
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

   async displayTest (controller, enable) {
     if (undefined === enable) {
       enable = controller;
       for (controller = 0; controller < this.controllerCount; controller++) {
         setController(this, controller)
         await shiftOut(this, Registers.DisplayTest, enable ? on : off)
       }
     } else {
       setController(this, controller)
       await shiftOut(this, Registers.DisplayTest, enable ? on : off)
     }
   }
   
   async reset (controller) {
     const zeroArray = new Array(8).fill(0)
     if (undefined === controller) {
       for (controller = 0; controller < this.controllerCount; controller++) {
         setController(this, controller)
         await shiftOut(this, Registers.DecodeMode, encodeByte(zeroArray))
         await shiftOut(this, Registers.ScanLimit, 7)
         await shiftOut(this, Registers.Shutdown, on)
         await this.displayTest(controller, false)
         await this.clear(controller)
       }
     } else {
       setController(this, controller)
       await shiftOut(this, Registers.DecodeMode, encodeByte(zeroArray))
       await shiftOut(this, Registers.ScanLimit, 7)
       await shiftOut(this, Registers.Shutdown, on)
       await this.displayTest(controller, false)
       await this.clear(controller)
     }
   }
   
   async clear (controller) {
     const matrix = emptyMatrix()
     if (undefined === controller) {
       for (controller = 0; controller < this.controllerCount; controller++) {
         setController(this, controller)
         await this.set(controller, matrix)
       }
     } else {
       setController(this, controller)
       await this.set(controller, matrix)
     }
   }
 
   async set (controller, matrix) {
     setController(this, controller)
     if (matrix.length !== 8) {
       throw new Error('Matrix height must be exactly 8')
     }

     return encodeMatrix(this, matrix)
   }
 
   async letter (controller, letter) {
    setController(this, controller)
    const matrix = getMatrix(this.font, letter)
    return encodeMatrix(this, matrix)
   }

   async setIntensity (controller, brightness) {
     if (undefined === brightness) {
       brightness = controller;
       if (0 > brightness > 15) {
         throw new Error('Brightness must be between 0 and 15')
       }
       for (controller = 0; controller < this.controllerCount; controller++) {
         setController(this, controller)
         await shiftOut(this, Registers.Intensity, brightness)
       }
     } else {
       if (0 > brightness > 15) {
         throw new Error('Brightness must be between 0 and 15')
       }
       setController(this, controller)
       await shiftOut(this, Registers.Intensity, brightness)
     }
   }

   async scroll (text, options) {
     const conf = { ...scrollOptions, ...options }
     let scrollIn = conf.scrollIn;
     if (scrollIn) {
         // Left pad of spaces for controller count facilitates smooth scroll into display.
         text = text.padStart(text.length + this.controllerCount, ' ');
     }
     const chars = text.split('');
     do {
       const rows = chars.reduce((out, letter) => {
           //out = out.concat(charToMatrix(this.font[letter.charCodeAt(0)]).map(r => r.reverse())/*
           out = out.concat(getMatrix(this.font, letter));
           return out;
       }, [])
       const matrixSize = 8;
       const paddedCount = rows.length + (matrixSize * this.controllerCount);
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
          rows.shift()
          await new Promise(resolve => setTimeout(resolve, conf.speed))
       }
     } while (conf.loop);   
   }
 }
 