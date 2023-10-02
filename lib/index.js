'use strict'
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

const SPI = require('pi-spi')
const transformations = require('./transformations')
const {reverseBits, 
  reverseElements, 
  reverseElementBits, 
  swapXAndYAxes8ByteArray, 
  encodeMatrixReduceBitsIfNecessary, 
  encodeByte, 
  rotate, 
  flip, 
  transform} = transformations
const {getFont} = require('./fonts')
const {Registers} = require('./registers')

const OFF = 0x00
const ON = 0x01

const DEFAULT_SCROLL_OPTIONS = {
  speed: 100,
  loop: true,
  scrollIn: false,
  glyphRotate: 0,
  glyphFlip: 'none',
  scrollIncrement: 1
}

const DEFAULT_OPTIONS = {
  device: '/dev/spidev0.0',
  controllerCount: 1,
  flip: 'none',
  rotate: 0,
  font: 'sinclair',
  reverseDisplayOrdering: false
}

class Max7219FontAdapter {
  constructor(fontName) {
    this.font = getFont(fontName)
  }

  getMatrix(letter) {
    const ascii = letter.charCodeAt(0)
    const charData = this.font[ascii]
    const charDataLength = charData.length

    if (charDataLength < 8) {
      const theArray = [0, 0, 0, 0, 0, 0, 0, 0]
      if (charDataLength > 0) {
        const theArgs = [0, charDataLength].concat(charData)
        Array.prototype.splice.apply(theArray, theArgs)
      }
      return theArray
    }
    return charData
  }
}

class OledFontAdapter {
  constructor(font) {
    const OHOP = Object.prototype.hasOwnProperty
    if (!font) {
      throw new Error('Invalid Font. Font specified is null or undefined.')
    }

    if (!(OHOP.call(font, 'width') && OHOP.call(font, 'height') && OHOP.call(font, 'lookup') && OHOP.call(font, 'fontData'))) {
      throw new Error('Unsupported Font. Font must be compliant with oled-font-pack font.')
    }

    if (font.height > 8 || font.width > 8) {
      throw new Error('Unsupported Oled Font. Both Oled font height and width must be <=8.')
    }

    this.font = font
  }

  static readMatrix(font, key) {
    const width = font.width,
      lookup = font.lookup,
      fontData = font.fontData

    let lookupIndex = lookup.indexOf(key)
    if (lookupIndex < 0) {
      console.log('checking space')
      lookupIndex = lookup.indexOf(' ')
    }

    if (lookupIndex < 0) {
      console.log('checking null character')
      lookupIndex = lookup.indexOf('\x00')
    }

    if (lookupIndex < 0) {
      throw new Error('The letter requested is not in the Oled font and the Oled font does not contain a glyph for space or \\x00.')
    }
    const dataStart = lookupIndex * width
    const charData = fontData.slice(dataStart, dataStart + width)
    const charDataLength = charData.length

    if (charDataLength < 8) {
      const theArray = [0, 0, 0, 0, 0, 0, 0, 0]
      if (charDataLength > 0) {
        const theArgs = [0, charDataLength].concat(charData)
        Array.prototype.splice.apply(theArray, theArgs)
      }
      return theArray
    }
    return charData
  }

  getMatrix(requested) {
    const font = this.font,
      lookup = font.lookup,
      fontData = font.fontData
    // In this version we support multi-character lookups ONLY for OLED fonts as the built-in 
    // fonts don't support indirect lookups.  
    // This allows for dynamic glyph creation by OR-ing 2 or more matrices.
    // Currently, we don't cache the merged results using the key that was presented.
    // Example '3.', '4:', etc...
    const key = String(requested)
    let lookupIndex = lookup.indexOf(key)
    let matrix = [0, 0, 0, 0, 0, 0, 0, 0]
    if (lookupIndex >= 0) {
      matrix = OledFontAdapter.readMatrix(font, key)
    } else {
      if (key.length) {
        const firstChar = key.charAt(0)
        matrix = OledFontAdapter.readMatrix(font, key.charAt(0))
        for (let i = 1; i < key.length; i++) {
          const trailingChar = key.charAt(i)
          const matrixToMerge = OledFontAdapter.readMatrix(font, trailingChar)
          matrix = matrix.map((e, idx) => e | matrixToMerge[idx])
        }
        // Cache any values where matrix merge was generated.
        if (key.length > 1) {
          lookup.push(key)
          fontData.push(...matrix)
        }
      }
    }
    return matrix
  }
}

module.exports = class Max7219 {
  constructor(options = {}) {
    const config = Object.assign({}, DEFAULT_OPTIONS, options)

    this.spi = SPI.initialize(config.device)
    this.controllerCount = config.controllerCount
    this.buffer = Buffer.alloc(config.controllerCount * 2)
    this.activeController = 0
    this.rotate = config.rotate
    this.flip = config.flip
    this.fontAdapter = Max7219.createFontAdapter(config.font)
    this.reverseDisplayOrdering = config.reverseDisplayOrdering
  }

  clear() {
    // if more than 0 arguments, the first argument is controller
    return (arguments.length > 0) ? this._clear(arguments[0]) : this._clear()
  }

  displayTest() {
    // if more than 1 argument, they are [controller, enable]
    return (arguments.length > 1) ? this._displayTest(arguments[1], arguments[0]) : this._displayTest(arguments[0])
  }

  reset() {
    // if more than 0 arguments, the first argument is controller
    return (arguments.length > 0) ? this._reset(arguments[0]) : this._reset()
  }

  setIntensity() {
    // if more than 1 argument, they are [controller, intensity]
    return (arguments.length > 1) ? this._setIntensity(arguments[1], arguments[0]) : this._setIntensity(arguments[0])
  }

  async _clear(controller) {
    for (let i = 0; i < 8; i++) {
      await this._shiftOut(Registers[`Digit${i}`], 0x00, controller)
    }
  }

  async _displayTest(enable, controller) {
    await this._shiftOut(Registers.DisplayTest, enable ? ON : OFF, controller)
    // Display test enable/disable requires approximately 250us of settling time so sleep for 10ms to be safe
    await delay(10)
  }

  async _reset(controller) {
    const DEFAULT_SCAN_LIMIT = 7
    const MATRIX_DECODE_MODE = 0
    await this._displayTest(false, controller)
    await this._shiftOut(Registers.Shutdown, OFF, controller)
    await this._shiftOut(Registers.DecodeMode, MATRIX_DECODE_MODE, controller)
    await this._shiftOut(Registers.ScanLimit, DEFAULT_SCAN_LIMIT, controller)
    await this._clear(controller)
    await this._setIntensity(0)
    await this._shiftOut(Registers.Shutdown, ON, controller)
  }

  async _setIntensity(brightness, controller) {
    if (0 > brightness > 15) {
      throw new Error('Brightness must be between 0 and 15')
    }
    await this._shiftOut(Registers.Intensity, brightness, controller)
  }

  set(controller, matrix, {
    rotate = this.rotate,
    flip = this.flip,
    lsbFirst = false
  } = {}) {
    if (matrix.length !== 8) {
      throw new Error('Matrix length must be exactly 8')
    }
    if (!matrix.every((element) => {
        let ret = true
        if (Array.isArray(element)) {
          ret &= (element.length === 8)
          ret &= element.every((inner) => ((typeof(inner) === 'number') && (inner >= 0x00 && inner <= 0x01)))
        } else if (typeof(element) === 'number') {
          ret &= (element >= 0x00 && element <= 0xFF)
        } else {
          ret = false
        }
        return ret
      })) {
      throw new Error('Matrix entry must be an array with 8 elements, if inner element is an array, this array must have 8 numbers(bits) with values that are either 0 or 1.  If inner element is a number (8 bits), it must have a value between 0 and 255.')
    }

    // Ensure that we only have byte values as array elements - collapse and encode any bit arrays.
    const encoded = encodeMatrixReduceBitsIfNecessary(matrix, lsbFirst)
    return this.installMatrix(controller, transform(encoded, rotate, flip))
  }

  letter(controller, letter) {
    return this.installMatrix(controller, transform(this.fontAdapter.getMatrix(letter), this.rotate, this.flip))
  }

  async display(text, start = 0, length = -1) {
    const controllerCount = this.controllerCount
    let displayText = text
    // skip past start characters if start > 0
    if (start > 0) {
      displayText = displayText.substring(start)
    }

    // Ensure we don't have more characters than controllers and ensure if text is too short we pad to controllerCount
    // length with spaces.
    let displayTextLength = Math.min(controllerCount, (length >= 0 && length <= displayText.length) ? length : displayText.length)
    displayText = displayText.substring(0, Math.min(controllerCount, displayTextLength)).padEnd(controllerCount, ' ')
    for (let controller = 0; controller < this.controllerCount; controller++) {
      await this.letter(controller, displayText.charAt(controller))
    }
  }

  async scroll(text, options) {
    const conf = {
      ...DEFAULT_SCROLL_OPTIONS,
      ...options
    }
    const {scrollIn, scrollIncrement, glyphRotate, glyphFlip} = conf;

    if (![0, 90, 180, 270].includes(glyphRotate)) {
      throw new Error('Value for \'glyphRotate\' must be 0, 90, 180, or 270 degrees.')
    }

    /********************************************************************************************************
     *  By default, glyphs in fonts are already rotated at 90 degrees.
     *  The default transformation algorithm performs as follows:
     *
     *  Rotation   0 - Rotates the matrix 90 degrees counter-clockwise.
     *  Rotation  90 - Returns the matrix as-is.
     *  Rotation 180 - Rotates the matrix 90 degrees clockwise.
     *  Rotation 270 - Rotates the matrix 180 degrees clockwise/counter-clockwise.
     *
     *  So, if user wants glyphRotation of 90 degrees, for example, we must use the table below to determine
     *  the actual rotation we must provide which is 180.  For 0 degrees, we must provide a value of 180 to
     *  the transformation algorithm.
     *
     *    0 --> 90
     *   90 --> 180
     *  180 --> 270
     *  270 --> 360
     *
     *  The adjusted rotation is glyphRotate + 90 modulo 360.
     *******************************************************************************************************/
    const matrixSize = 8, adjustedGlyphRotate = (glyphRotate + 90) % 360

    let adjustedScrollIncrement = scrollIncrement

    if (adjustedScrollIncrement <= 0) {
      adjustedScrollIncrement = 1
    }

    // Ensure we don't scroll more than the number of pixels we have in our matrices.
    adjustedScrollIncrement = Math.min(this.controllerCount * matrixSize, adjustedScrollIncrement)

    let displayText = text
    if (scrollIn) {
      // Left pad of spaces for controller count facilitates smooth scroll into display.
      displayText = displayText.padStart(displayText.length + this.controllerCount, ' ')
    }
    const chars = displayText.split('')
    do {
      const rows = chars.reduce((out, letter) => {
        out = out.concat(transform(this.fontAdapter.getMatrix(letter), adjustedGlyphRotate, glyphFlip))
        return out
      }, [])

      const paddedCount = (rows.length + (matrixSize * this.controllerCount)) / adjustedScrollIncrement

      for (let iteration = 0; iteration < paddedCount; iteration++) {
        for (let controller = 0; controller < this.controllerCount; controller++) {
          let offset = controller * matrixSize
          let matrix = rows.slice(offset, offset + matrixSize)
          if (matrix.length < matrixSize) {
            const oldSize = matrix.length
            matrix.length = matrixSize
            matrix.fill(0, oldSize)
          }
          await this.installMatrix(controller, transform(matrix, this.rotate, this.flip))
        }
        let shiftCount = adjustedScrollIncrement
        while (shiftCount--) {
          if (rows.length) {
            rows.shift()
          }
        }
        await new Promise(resolve => setTimeout(resolve, conf.speed))
      }
    } while (conf.loop)
  }

  _shiftOut(firstByte, secondByte, controller) {
    const spi = this.spi, 
      buffer = this.buffer, 
      reverseDisplayOrdering = this.reverseDisplayOrdering,
      controllerCount = this.controllerCount
      
    return new Promise((resolve, reject) => {
      if (isNaN(controller)) {
        // Request is for all controllers
        for (let i = 0; i < buffer.length; i+=2) {
          buffer[i] = firstByte
          buffer[i + 1] = secondByte
        }
      } else {
        if (controller < 0 || controller >= this.controllerCount) {
          throw new Error(`Requested controller ${controller} is not configured.`)
        }
        for (let i = 0; i < buffer.length; i += 2) {
          buffer[i] = Registers.NoOp
          buffer[i + 1] = 0x00
        }
        // new code to support reversing display order if needed (rotation outside of 0 degrees may require you to change this.
        let offset = (reverseDisplayOrdering ? controllerCount - 1 - controller : controller) * 2
        buffer[offset] = firstByte
        buffer[offset + 1] = secondByte
      } 
      spi.write(buffer, err => {
        if (err) {
          reject(err)
        }
        resolve()
      })
    })
  }

  installMatrix(controller, matrix) {
    if (matrix.length != 8) {
      throw new Error('Matrix height must be exactly 8')
    }
    const columns = matrix.map((column, i) => {
      if ((column < 0 || column > 0xFF)) {
        throw new Error('Matrix column byte value must be between 0 and 255 inclusive.')
      }
      return this._shiftOut(Registers[`Digit${i}`], column, controller)
    })

    return Promise.all(columns)
  }

  static emptyMatrix() {
    return [0, 0, 0, 0, 0, 0, 0, 0]
  }

  static createFontAdapter(fontNameOrFont) {
    return typeof(fontNameOrFont) === 'string' ? new Max7219FontAdapter(fontNameOrFont) : new OledFontAdapter(fontNameOrFont)
  }

  static transformations = transformations
}
