'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const {
  Max7219FontAdapter,
  OledFontAdapter,
  createFontAdapter
} = require('../../lib/fontAdapter')

describe('fontAdapter.js', () => {
  describe('Max7219FontAdapter', () => {
    it('loads a built-in font and returns an 8-byte matrix for 8-byte glyphs', () => {
      const adapter = new Max7219FontAdapter('sinclair')
      const matrix = adapter.getMatrix('A')
      assert.equal(Array.isArray(matrix), true)
      assert.equal(matrix.length, 8)
    })

    it('right-pads glyphs shorter than 8 bytes with zeros and falls back to space for out-of-range characters', () => {
      const adapter = new Max7219FontAdapter('tiny')
      const matrix = adapter.getMatrix('!')
      assert.equal(matrix.length, 8)
      assert.equal(matrix[7], 0)

      // Exercise the fallback to space (0x20) when charCode > 255 or empty string
      assert.deepEqual(adapter.getMatrix('😀'), [0, 0, 0, 0, 0, 0, 0, 0])
      assert.deepEqual(adapter.getMatrix(''), [0, 0, 0, 0, 0, 0, 0, 0])

      // Exercise the charDataLength === 0 branch without polluting the shared font table
      adapter._font[999] = []
      try {
        const emptyMatrix = adapter.getMatrix(String.fromCharCode(999))
        assert.deepEqual(emptyMatrix, [0, 0, 0, 0, 0, 0, 0, 0])
      } finally {
        delete adapter._font[999]
      }
    })
  })

  describe('OledFontAdapter', () => {
    it('validates font presence, required oled-font-pack properties, and <= 8x8 dimensions', () => {
      assert.throws(
        () => new OledFontAdapter(null),
        /Invalid Font\. Font specified is null or undefined\./
      )
      assert.throws(
        () => new OledFontAdapter(undefined),
        /Invalid Font\. Font specified is null or undefined\./
      )
      assert.throws(
        () => new OledFontAdapter({ width: 5, height: 7 }),
        /Unsupported Font\. Font must be compliant with oled-font-pack font\./
      )
      assert.throws(
        () => new OledFontAdapter({ width: 9, height: 7, lookup: ['A'], fontData: [] }),
        /Unsupported Oled Font\. Both Oled font height and width must be <=8\./
      )
      assert.throws(
        () => new OledFontAdapter({ width: 5, height: 9, lookup: ['A'], fontData: [] }),
        /Unsupported Oled Font\. Both Oled font height and width must be <=8\./
      )
    })

    it('reads single glyphs and zero-pads fonts narrower than 8 columns', () => {
      const font = {
        width: 5,
        height: 7,
        lookup: [' ', 'A', '.'],
        fontData: [
          0x00, 0x00, 0x00, 0x00, 0x00, // ' '
          0x7E, 0x11, 0x11, 0x11, 0x7E, // 'A'
          0x00, 0x60, 0x60, 0x00, 0x00  // '.'
        ]
      }
      const adapter = new OledFontAdapter(font)
      assert.deepEqual(adapter.getMatrix('A'), [0x7E, 0x11, 0x11, 0x11, 0x7E, 0, 0, 0])
    })

    it('supports full 8-column OLED fonts without extra zero-padding (lines 120)', () => {
      const font = {
        width: 8,
        height: 8,
        lookup: ['X'],
        fontData: [0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88]
      }
      const adapter = new OledFontAdapter(font)
      assert.deepEqual(adapter.getMatrix('X'), [0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88])
    })

    it('handles empty slice when fontData is shorter than lookup offset (charDataLength === 0)', () => {
      const font = {
        width: 5,
        height: 7,
        lookup: ['A', 'B'],
        fontData: [0x01, 0x02, 0x03, 0x04, 0x05] // 'B' at offset 5 has 0 bytes
      }
      assert.deepEqual(OledFontAdapter.readMatrix(font, 'B'), [0, 0, 0, 0, 0, 0, 0, 0])
    })

    it('falls back to space (" "), then null ("\\x00"), and throws if neither exists (lines 102-107)', () => {
      const spaceFallbackFont = {
        width: 3,
        height: 5,
        lookup: [' ', 'A'],
        fontData: [
          0x01, 0x02, 0x03, // ' '
          0x10, 0x20, 0x30  // 'A'
        ]
      }
      assert.deepEqual(OledFontAdapter.readMatrix(spaceFallbackFont, 'Z'), [0x01, 0x02, 0x03, 0, 0, 0, 0, 0])

      const nullFallbackFont = {
        width: 3,
        height: 5,
        lookup: ['\x00', 'A'],
        fontData: [
          0x04, 0x05, 0x06, // '\x00'
          0x10, 0x20, 0x30  // 'A'
        ]
      }
      assert.deepEqual(OledFontAdapter.readMatrix(nullFallbackFont, 'Z'), [0x04, 0x05, 0x06, 0, 0, 0, 0, 0])

      const noFallbackFont = {
        width: 3,
        height: 5,
        lookup: ['A'],
        fontData: [0x10, 0x20, 0x30]
      }
      assert.throws(
        () => OledFontAdapter.readMatrix(noFallbackFont, 'Z'),
        /The letter requested is not in the Oled font and the Oled font does not contain a glyph for space or \\x00\./
      )
    })

    it('merges multi-character strings via bitwise OR and caches the merged glyph without mutating the font', () => {
      const font = {
        width: 8,
        height: 8,
        lookup: ['3', '.'],
        fontData: [
          0x41, 0x49, 0x49, 0x36, 0x00, 0x00, 0x00, 0x00, // '3'
          0x00, 0x00, 0x00, 0x00, 0x00, 0x60, 0x60, 0x00  // '.'
        ]
      }
      const adapter = new OledFontAdapter(font)

      const merged = adapter.getMatrix('3.')
      assert.deepEqual(merged, [0x41, 0x49, 0x49, 0x36, 0x00, 0x60, 0x60, 0x00])
      assert.equal(font.lookup.includes('3.'), false)
      assert.equal(font.fontData.length, 16)
      assert.equal(adapter._mergedCache.has('3.'), true)

      // Subsequent lookup hits the cached entry directly
      const cached = adapter.getMatrix('3.')
      assert.strictEqual(cached, merged)
    })

    it('returns an 8-byte zero matrix when getMatrix("") is called with an empty string', () => {
      const font = {
        width: 5,
        height: 7,
        lookup: ['A'],
        fontData: [1, 2, 3, 4, 5]
      }
      const adapter = new OledFontAdapter(font)
      assert.deepEqual(adapter.getMatrix(''), [0, 0, 0, 0, 0, 0, 0, 0])
    })
  })

  describe('createFontAdapter', () => {
    it('creates Max7219FontAdapter for string names and OledFontAdapter for font objects', () => {
      const builtIn = createFontAdapter('cp437')
      assert.equal(builtIn instanceof Max7219FontAdapter, true)

      const oled = createFontAdapter({
        width: 5,
        height: 7,
        lookup: ['A'],
        fontData: [1, 2, 3, 4, 5]
      })
      assert.equal(oled instanceof OledFontAdapter, true)
      
      const existing = createFontAdapter('sinclair')
      assert.strictEqual(createFontAdapter(existing), existing)
    })
  })
})
