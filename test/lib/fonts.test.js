'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { getFont } = require('../../lib/fonts')

describe('fonts', () => {
  const EXPECTED_FONTS = {
    cp437: 8,
    sinclair: 8,
    lcd: 8,
    ukr: 8,
    tiny: 4
  }

  for (const [fontName, expectedWidth] of Object.entries(EXPECTED_FONTS)) {
    it(`loads "${fontName}" with 256 glyphs of width ${expectedWidth} and valid byte entries`, () => {
      const font = getFont(fontName)
      assert.ok(Array.isArray(font))
      assert.equal(font.length, 256)

      for (let code = 0; code < 256; code++) {
        const glyph = font[code]
        assert.ok(Array.isArray(glyph), `${fontName}[0x${code.toString(16)}] should be an array`)
        assert.equal(glyph.length, expectedWidth, `${fontName}[0x${code.toString(16)}] should have ${expectedWidth} columns`)

        for (let col = 0; col < glyph.length; col++) {
          const byte = glyph[col]
          assert.equal(typeof byte, 'number')
          assert.ok(Number.isInteger(byte) && byte >= 0x00 && byte <= 0xFF)
        }
      }
    })
  }

  it('renders non-blank glyphs for visible ASCII characters ("A", "0") and blank for space (" ")', () => {
    for (const fontName of Object.keys(EXPECTED_FONTS)) {
      const font = getFont(fontName)
      const spaceGlyph = font[' '.charCodeAt(0)]
      const letterAGlyph = font['A'.charCodeAt(0)]
      const digit0Glyph = font['0'.charCodeAt(0)]

      assert.ok(spaceGlyph.every(b => b === 0x00), `${fontName} space should be all zeros`)
      assert.ok(letterAGlyph.some(b => b !== 0x00), `${fontName} 'A' should have lit pixels`)
      assert.ok(digit0Glyph.some(b => b !== 0x00), `${fontName} '0' should have lit pixels`)
    }
  })

  it('throws an Error when given an unknown font name', () => {
    assert.throws(() => getFont('nonexistent-font'), /Invalid font "nonexistent-font"/)
    assert.throws(() => getFont(''), /Invalid font/)
  })
})
