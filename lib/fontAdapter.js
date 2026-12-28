'use strict'
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const { getFont } = require('./fonts')

/**
 * @typedef {import('./fonts').BuiltInFontName} BuiltInFontName
 */

/**
 * @typedef {Object} OledFont
 * @property {number} width - Glyph width in pixels (<= 8).
 * @property {number} height - Glyph height in pixels (<= 8).
 * @property {string[]} lookup - Ordered list of supported character keys.
 * @property {number[]} fontData - Flat byte array containing glyph bitmaps.
 */

/**
 * Font adapter for built-in MAX7219 ASCII bitmap fonts.
 */
class Max7219FontAdapter {
  /**
   * Creates a new Max7219FontAdapter instance.
   *
   * @param {BuiltInFontName} fontName - Name of a built-in MAX7219 font (e.g., `'sinclair'`, `'cp437'`, `'tiny'`).
   */
  constructor(fontName) {
    this.font = getFont(fontName)
  }

  /**
   * Retrieves an 8-byte column bitmap matrix for a single character, right-padding with zeros if shorter than 8 bytes.
   *
   * @param {string} letter - Single character to look up.
   * @returns {number[]} 8-element array of byte values representing the character glyph.
   */
  getMatrix(letter) {
    const ascii = letter.charCodeAt(0)
    const charData = this.font[ascii] || this.font[0x20]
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

/**
 * Font adapter for `oled-font-pack` compatible font definitions, supporting dynamic multi-character glyph merging.
 */
class OledFontAdapter {
  /**
   * Creates a new OledFontAdapter instance and validates font structure and dimensions.
   *
   * @param {OledFont} font - Font object compliant with `oled-font-pack`.
   * @throws {Error} If the font is null/undefined, missing required properties, or exceeds 8x8 pixels.
   */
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

  /**
   * Reads a single glyph bitmap from an OLED font, falling back to space (`' '`) or null (`'\x00'`) if missing.
   *
   * @param {OledFont} font - Source OLED font object.
   * @param {string} key - Lookup key for the glyph.
   * @returns {number[]} 8-element byte array representing the character glyph.
   * @throws {Error} If neither the key nor fallback space/null glyphs exist in the font.
   */
  static readMatrix(font, key) {
    const width = font.width,
      lookup = font.lookup,
      fontData = font.fontData

    let lookupIndex = lookup.indexOf(key)
    if (lookupIndex < 0) {
      lookupIndex = lookup.indexOf(' ')
    }

    if (lookupIndex < 0) {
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

  /**
   * Retrieves an 8-byte matrix for a single character or merges multiple characters via bitwise OR (e.g., `'3.'`, `'4:'`).
   * Merged multi-character glyphs are cached into the font lookup table.
   *
   * @param {string} requested - Single character or multi-character string to combine into one 8x8 glyph.
   * @returns {number[]} 8-element byte array representing the resulting glyph.
   */
  getMatrix(requested) {
    const font = this.font,
      lookup = font.lookup,
      fontData = font.fontData
    const key = String(requested)
    let lookupIndex = lookup.indexOf(key)
    let matrix = [0, 0, 0, 0, 0, 0, 0, 0]
    if (lookupIndex >= 0) {
      matrix = OledFontAdapter.readMatrix(font, key)
    } else {
      if (key.length) {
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

/**
 * Instantiates the appropriate font adapter (`Max7219FontAdapter` for built-in font names,
 * or `OledFontAdapter` for `oled-font-pack` font objects), or returns an existing adapter unchanged.
 *
 * @param {BuiltInFontName|OledFont|Max7219FontAdapter|OledFontAdapter} fontNameOrFont - Built-in font name, OLED font object, or font adapter.
 * @returns {Max7219FontAdapter|OledFontAdapter} Configured font adapter instance.
 */
function createFontAdapter(fontNameOrFont) {
  if (fontNameOrFont && typeof fontNameOrFont.getMatrix === 'function') {
    return fontNameOrFont
  }
  return typeof fontNameOrFont === 'string'
    ? new Max7219FontAdapter(fontNameOrFont)
    : new OledFontAdapter(fontNameOrFont)
}

module.exports = {
  Max7219FontAdapter,
  OledFontAdapter,
  createFontAdapter
}