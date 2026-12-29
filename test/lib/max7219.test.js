'use strict'

const { describe, it, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const Module = require('node:module')

const spiWrites = []
let spiNextError = null

const mockSpi = {
  initialize(device) {
    mockSpi.lastDevice = device
    return {
      write(buffer, cb) {
        spiWrites.push(Buffer.from(buffer))
        if (cb) {
          const err = spiNextError
          spiNextError = null
          cb(err)
        }
      }
    }
  }
}

const origLoad = Module._load
Module._load = function (request, parent, isMain) {
  if (request === 'pi-spi') return mockSpi
  return origLoad.apply(this, arguments)
}

let Max7219
try {
  Max7219 = require('../../lib/max7219')
} finally {
  Module._load = origLoad
}

const { Registers } = require('../../lib/registers')
const { Transforms, TransformBuilder } = require('../../lib/transform')
const { Max7219FontAdapter, OledFontAdapter } = require('../../lib/fontAdapter')
const { rowsToBigIntMSB } = require('../../lib/bitboard8x8')

function decodeFrames(writes, controllerCount) {
  const frames = []
  for (let f = 0; f + 8 <= writes.length; f += 8) {
    const controllers = Array.from({ length: controllerCount }, () => new Array(8).fill(0))
    for (let d = 0; d < 8; d++) {
      const buf = writes[f + d]
      for (let slot = 0; slot < controllerCount; slot++) {
        controllers[slot][d] = buf[slot * 2 + 1]
      }
    }
    frames.push(controllers)
  }
  return frames
}

describe('Max7219', () => {
  beforeEach(() => {
    spiWrites.length = 0
    spiNextError = null
  })

  describe('constructor, private fields, and option validation', () => {
    it('initializes private backing fields and defaults cleanly', () => {
      const m = new Max7219()
      assert.equal(mockSpi.lastDevice, '/dev/spidev0.0')
      assert.equal(m.controllerCount, 1)
      assert.equal(m._controllerCount, 1)
      assert.equal(m._buffer.length, 2)
      assert.ok(m._spi)
      assert.equal(m.reverseControllerOrder, false)
      assert.equal(m._reverseControllerOrder, false)
      assert.equal(m.controllerOrder, null)
      assert.equal(m._controllerOrder, null)
      assert.equal(m.transform, null)
      assert.equal(m._transform, null)
      assert.deepEqual(m.controllerTransforms, [null])
      assert.deepEqual(m._controllerTransforms, [null])
      assert.ok(m._fontAdapter instanceof Max7219FontAdapter)
    })

    it('accepts custom options in constructor and validates controllerCount', () => {
      assert.throws(() => new Max7219({ controllerCount: 0 }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: -1 }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 1.5 }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: '2' }), RangeError)

      const m = new Max7219({
        device: '/dev/spidev0.1',
        controllerCount: 3,
        transform: Transforms.rotate90,
        controllerTransforms: { 1: Transforms.rotate180 },
        reverseControllerOrder: true,
        controllerOrder: [2, 0, 1],
        font: 'cp437'
      })

      assert.equal(mockSpi.lastDevice, '/dev/spidev0.1')
      assert.equal(m.controllerCount, 3)
      assert.equal(m._buffer.length, 6)
      assert.equal(m.reverseControllerOrder, true)
      assert.deepEqual(m.controllerOrder, [2, 0, 1])
      assert.strictEqual(m.transform, Transforms.rotate90)
      assert.deepEqual(m.controllerTransforms, [null, Transforms.rotate180, null])

      const customAdapter = Max7219.createFontAdapter('tiny')
      assert.strictEqual(Max7219.createFontAdapter(customAdapter), customAdapter)

      const mWithAdapter = new Max7219({ font: customAdapter })
      assert.strictEqual(mWithAdapter.fontAdapter, customAdapter)
    })

    it('validates controllerOrder type, length, bounds, non-integers, and duplicates', () => {
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: 'bad' }), TypeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: 123 }), TypeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: [0] }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: [0, 1, 2] }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: [0, 2] }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: [-1, 0] }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: [0, 1.5] }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerOrder: [1, 1] }), RangeError)

      const m = new Max7219({ controllerCount: 3, controllerOrder: [2, 0, 1] })
      assert.deepEqual(m.controllerOrder, [2, 0, 1])
    })

    it('validates transform and controllerTransforms in constructor', () => {
      assert.throws(() => new Max7219({ transform: 'bad' }), TypeError)
      assert.throws(() => new Max7219({ transform: {} }), TypeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerTransforms: 'bad' }), TypeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerTransforms: { 5: Transforms.rotate180 } }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerTransforms: { '-1': Transforms.rotate180 } }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerTransforms: { '0.5': Transforms.rotate180 } }), RangeError)
      assert.throws(() => new Max7219({ controllerCount: 2, controllerTransforms: { 0: {} } }), TypeError)
    })
  })

  describe('getters and setters', () => {
    it('enforces read-only controllerCount getter', () => {
      const m = new Max7219({ controllerCount: 2 })
      assert.equal(m.controllerCount, 2)
      assert.throws(() => { m.controllerCount = 4 }, TypeError)
    })

    it('gets and sets reverseControllerOrder with boolean coercion', () => {
      const m = new Max7219({ controllerCount: 2 })
      assert.equal(m.reverseControllerOrder, false)

      m.reverseControllerOrder = 1
      assert.equal(m.reverseControllerOrder, true)
      assert.equal(m._reverseControllerOrder, true)

      m.reverseControllerOrder = 0
      assert.equal(m.reverseControllerOrder, false)
      assert.equal(m._reverseControllerOrder, false)
    })

    it('gets and sets controllerOrder with defensive copies, null reset, and validation', () => {
      const m = new Max7219({ controllerCount: 3 })
      const input = [1, 2, 0]
      m.controllerOrder = input

      input[0] = 99
      assert.deepEqual(m.controllerOrder, [1, 2, 0])

      const returned = m.controllerOrder
      returned[0] = 88
      assert.deepEqual(m.controllerOrder, [1, 2, 0])

      assert.throws(() => { m.controllerOrder = 'invalid' }, TypeError)
      assert.throws(() => { m.controllerOrder = [0, 1] }, RangeError)
      assert.throws(() => { m.controllerOrder = [0, 1, 3] }, RangeError)
      assert.throws(() => { m.controllerOrder = [0, 0, 1] }, RangeError)

      m.controllerOrder = null
      assert.equal(m.controllerOrder, null)
      m.controllerOrder = [2, 1, 0]
      m.controllerOrder = undefined
      assert.equal(m.controllerOrder, null)
    })

    it('gets and sets transform with validation and null/undefined reset', () => {
      const m = new Max7219({ controllerCount: 2 })
      assert.equal(m.transform, null)

      m.transform = Transforms.clockwise90
      assert.strictEqual(m.transform, Transforms.clockwise90)
      assert.strictEqual(m._transform, Transforms.clockwise90)

      assert.throws(() => { m.transform = 'not-a-transform' }, TypeError)
      assert.throws(() => { m.transform = { apply: 'not-a-fn' } }, TypeError)

      m.transform = null
      assert.equal(m.transform, null)
      m.transform = Transforms.rotate180
      m.transform = undefined
      assert.equal(m.transform, null)
    })

    it('gets and sets controllerTransforms with sparse maps, arrays, defensive copies, and validation', () => {
      const m = new Max7219({ controllerCount: 3 })
      assert.deepEqual(m.controllerTransforms, [null, null, null])

      m.controllerTransforms = { 0: Transforms.flipHorizontal, 1: null, 2: Transforms.rotate90 }
      assert.deepEqual(m.controllerTransforms, [Transforms.flipHorizontal, null, Transforms.rotate90])

      const copy = m.controllerTransforms
      copy[1] = Transforms.rotate180
      assert.strictEqual(m.controllerTransforms[1], null)

      m.controllerTransforms = [null, Transforms.rotate180]
      assert.deepEqual(m.controllerTransforms, [null, Transforms.rotate180, null])

      assert.throws(() => { m.controllerTransforms = 'invalid' }, TypeError)
      assert.throws(() => { m.controllerTransforms = { 3: Transforms.rotate90 } }, RangeError)
      assert.throws(() => { m.controllerTransforms = { 0: 'invalid' } }, TypeError)
      assert.throws(() => {
        m.controllerTransforms = [Transforms.rotate90, Transforms.rotate90, Transforms.rotate90, Transforms.rotate90]
      }, RangeError)

      m.controllerTransforms = null
      assert.deepEqual(m.controllerTransforms, [null, null, null])
      m.controllerTransforms = { 0: Transforms.rotate90 }
      m.controllerTransforms = undefined
      assert.deepEqual(m.controllerTransforms, [null, null, null])
    })

    it('gets and sets font with built-in font names, oled-font-pack objects, adapters, and validation', async () => {
      const m = new Max7219({ controllerCount: 1, font: 'sinclair' })
      assert.strictEqual(m.fontAdapter, m._fontAdapter)
      assert.ok(m.fontAdapter instanceof Max7219FontAdapter)

      // Install built-in font name
      m.installFont('tiny')
      assert.strictEqual(m.fontAdapter, m._fontAdapter)
      await m.letter(0, 'A')
      assert.deepEqual(spiWrites.map(b => b[1]), Max7219.createFontAdapter('tiny').getMatrix('A'))

      // Set by oled-font-pack object
      const oledFont = {
        width: 3,
        height: 8,
        lookup: [' ', 'Z'],
        fontData: [0x00, 0x00, 0x00, 0x91, 0xA1, 0xC1]
      }
      m.installFont(oledFont)
      assert.ok(m.fontAdapter instanceof OledFontAdapter)

      // Set by pre-built adapter instance via setter and installFont()
      const sinclairAdapter = Max7219.createFontAdapter('sinclair')
      m.fontAdapter = sinclairAdapter
      assert.strictEqual(m.fontAdapter, sinclairAdapter)

      const tinyAdapter = Max7219.createFontAdapter('tiny')
      m.installFont(tinyAdapter)
      assert.strictEqual(m.fontAdapter, tinyAdapter)

      assert.throws(() => { m.installFont(null) }, TypeError)
      assert.throws(() => { m.installFont(undefined) }, TypeError)
      assert.throws(() => { m.installFont('') }, TypeError)

      // Rejects null, undefined, empty string, raw strings on fontAdapter, and invalid font names on installFont
      assert.throws(() => { m.fontAdapter = null }, TypeError)
      assert.throws(() => { m.fontAdapter = undefined }, TypeError)
      assert.throws(() => { m.fontAdapter = '' }, TypeError)
      assert.throws(() => { m.fontAdapter = 'nonexistent-font' }, TypeError)
      assert.throws(() => { m.fontAdapter = {} }, TypeError)
      assert.throws(() => { m.installFont('nonexistent-font') }, Error)
    })
  })

  describe('hardware control methods (clear, reset, displayTest, shutdown, setIntensity)', () => {
    it('broadcasts and targets individual controllers for clear, reset, displayTest, shutdown, and setIntensity', async () => {
      const m = new Max7219({ controllerCount: 2, reverseControllerOrder: true })

      await m.clear()
      assert.equal(spiWrites.length, 8)
      assert.deepEqual([...spiWrites[0]], [Registers.Digit0, 0x00, Registers.Digit0, 0x00])

      spiWrites.length = 0
      await m.clear(0)
      assert.equal(spiWrites.length, 8)
      assert.deepEqual([...spiWrites[0]], [Registers.NoOp, 0x00, Registers.Digit0, 0x00])

      spiWrites.length = 0
      await m.displayTest(true)
      await m.displayTest(0, false)
      assert.deepEqual([...spiWrites[0]], [Registers.DisplayTest, 0x01, Registers.DisplayTest, 0x01])
      assert.deepEqual([...spiWrites[1]], [Registers.NoOp, 0x00, Registers.DisplayTest, 0x00])

      spiWrites.length = 0
      await m.shutdown(true)
      await m.shutdown(false)
      await m.shutdown(0, true)
      await m.shutdown(1, false)
      assert.deepEqual([...spiWrites[0]], [Registers.Shutdown, 0x00, Registers.Shutdown, 0x00])
      assert.deepEqual([...spiWrites[1]], [Registers.Shutdown, 0x01, Registers.Shutdown, 0x01])
      assert.deepEqual([...spiWrites[2]], [Registers.NoOp, 0x00, Registers.Shutdown, 0x00])
      assert.deepEqual([...spiWrites[3]], [Registers.Shutdown, 0x01, Registers.NoOp, 0x00])
      await assert.rejects(() => m.shutdown(2, true), RangeError)
      await assert.rejects(() => m.shutdown(-1, false), RangeError)

      spiWrites.length = 0
      await m.setIntensity(12)
      await m.setIntensity(0, 5)
      assert.deepEqual([...spiWrites[0]], [Registers.Intensity, 12, Registers.Intensity, 12])
      assert.deepEqual([...spiWrites[1]], [Registers.NoOp, 0x00, Registers.Intensity, 5])
      await assert.rejects(() => m.setIntensity(16), RangeError)
      await assert.rejects(() => m.setIntensity(-1), RangeError)

      spiWrites.length = 0
      await m.reset()
      assert.equal(spiWrites.length, 14)
      assert.deepEqual([...spiWrites[0]], [Registers.DisplayTest, 0x00, Registers.DisplayTest, 0x00])
      assert.deepEqual([...spiWrites[12]], [Registers.Intensity, 3, Registers.Intensity, 3])
      assert.deepEqual([...spiWrites[spiWrites.length - 1]], [Registers.Shutdown, 0x01, Registers.Shutdown, 0x01])

      spiWrites.length = 0
      await m.reset(1)
      assert.equal(spiWrites.length, 14)
      assert.deepEqual([...spiWrites[12]], [Registers.Intensity, 3, Registers.NoOp, 0x00])

      await assert.rejects(() => m.clear(2), RangeError)
      await assert.rejects(() => m.reset(-1), RangeError)
      await assert.rejects(() => m._shiftOut(Registers.NoOp, 0, 5), RangeError)
    })

    it('rejects non-integer controller indices and non-boolean enable flags to prevent type coercion', async () => {
      const m = new Max7219({ controllerCount: 2 })

      await assert.rejects(() => m.reset(true), TypeError)
      await assert.rejects(() => m.reset(null), TypeError)
      await assert.rejects(() => m.clear(false), TypeError)
      await assert.rejects(() => m.clear('0'), TypeError)
      await assert.rejects(() => m.clear(1.5), TypeError)

      await assert.rejects(() => m.shutdown(true, 0), TypeError)
      await assert.rejects(() => m.shutdown(1), TypeError)
      await assert.rejects(() => m.displayTest(true, 0), TypeError)
      await assert.rejects(() => m.displayTest(1), TypeError)

      await assert.rejects(() => m.setIntensity(true), TypeError)
      await assert.rejects(() => m.setIntensity(false, 5), TypeError)
      await assert.rejects(() => m.setIntensity(0, 3.5), TypeError)

      assert.throws(() => m.set(true, 0n), TypeError)
      assert.throws(() => m.set(undefined, 0n), TypeError)
      assert.throws(() => m.set(2, 0n), RangeError)
      await assert.rejects(() => m._installMatrix(false, 0n), TypeError)
      await assert.rejects(() => m._installMatrix(undefined, 0n), TypeError)
      await assert.rejects(() => m._installMatrix(2, 0n), RangeError)
    })

    it('rejects when SPI write returns an error', async () => {
      const m = new Max7219({ controllerCount: 1 })
      spiNextError = new Error('SPI bus failure')
      await assert.rejects(() => m.clear(), /SPI bus failure/)
    })
  })

  describe('letter(), display(), and per-call font overrides', () => {
    it('renders single letters and respects per-call font override without mutating instance _fontAdapter', async () => {
      const m = new Max7219({ controllerCount: 2, font: 'sinclair' })
      const defaultAdapter = m._fontAdapter
      const tinyAdapter = Max7219.createFontAdapter('tiny')

      await m.letter(0, 'A', { font: 'tiny' })
      assert.strictEqual(m._fontAdapter, defaultAdapter)
      assert.deepEqual(spiWrites.map(b => b[1]), tinyAdapter.getMatrix('A'))

      spiWrites.length = 0
      await m.letter(0, 'A')
      assert.deepEqual(spiWrites.map(b => b[1]), defaultAdapter.getMatrix('A'))

      const oledFont = {
        width: 3,
        height: 8,
        lookup: [' ', 'X'],
        fontData: [0x00, 0x00, 0x00, 0x81, 0x42, 0x81]
      }
      const oledAdapter = Max7219.createFontAdapter(oledFont)
      assert.ok(oledAdapter instanceof OledFontAdapter)

      spiWrites.length = 0
      await m.letter(1, 'X', { font: oledAdapter })
      assert.deepEqual(spiWrites.map(b => b[3]), [0x81, 0x42, 0x81, 0, 0, 0, 0, 0])
    })

    it('coerces finite numeric values to strings in letter()', async () => {
      const m = new Max7219({ controllerCount: 2, font: 'sinclair' })
      const sinclairAdapter = Max7219.createFontAdapter('sinclair')

      await m.letter(0, 7)
      assert.deepEqual(spiWrites.map(b => b[1]), sinclairAdapter.getMatrix('7'))

      spiWrites.length = 0
      await m.letter(0, 0)
      assert.deepEqual(spiWrites.map(b => b[1]), sinclairAdapter.getMatrix('0'))

      // Multi-digit number merges glyphs when paired with an OledFontAdapter
      const oledFont = {
        width: 3,
        height: 8,
        lookup: [' ', '1', '2'],
        fontData: [
          0x00, 0x00, 0x00, // ' '
          0x01, 0x01, 0x01, // '1'
          0x10, 0x10, 0x10  // '2'
        ]
      }
      spiWrites.length = 0
      await m.letter(1, 12, { font: oledFont })
      assert.deepEqual(spiWrites.map(b => b[3]), [0x11, 0x11, 0x11, 0, 0, 0, 0, 0])
    })

    it('supports both options-object and legacy positional display(text, start, length, options) signatures', async () => {
      const m = new Max7219({ controllerCount: 4, font: 'sinclair' })
      const sinclairAdapter = Max7219.createFontAdapter('sinclair')
      const tinyAdapter = Max7219.createFontAdapter('tiny')

      await m.display('HI')
      assert.equal(spiWrites.length, 32)
      assert.deepEqual(spiWrites.slice(0, 8).map(b => b[1]), sinclairAdapter.getMatrix('H'))
      assert.deepEqual(spiWrites.slice(8, 16).map(b => b[3]), sinclairAdapter.getMatrix('I'))
      assert.deepEqual(spiWrites.slice(16, 24).map(b => b[5]), sinclairAdapter.getMatrix(' '))
      assert.deepEqual(spiWrites.slice(24, 32).map(b => b[7]), sinclairAdapter.getMatrix(' '))

      spiWrites.length = 0
      await m.display('HI', 0, 10)
      assert.equal(spiWrites.length, 32)
      assert.deepEqual(spiWrites.slice(0, 8).map(b => b[1]), sinclairAdapter.getMatrix('H'))
      assert.deepEqual(spiWrites.slice(8, 16).map(b => b[3]), sinclairAdapter.getMatrix('I'))

      spiWrites.length = 0
      await m.display('HELLO', 1, 2)
      assert.equal(spiWrites.length, 32)
      assert.deepEqual(spiWrites.slice(0, 8).map(b => b[1]), sinclairAdapter.getMatrix('E'))
      assert.deepEqual(spiWrites.slice(8, 16).map(b => b[3]), sinclairAdapter.getMatrix('L'))
      assert.deepEqual(spiWrites.slice(16, 24).map(b => b[5]), sinclairAdapter.getMatrix(' '))
      assert.deepEqual(spiWrites.slice(24, 32).map(b => b[7]), sinclairAdapter.getMatrix(' '))

      spiWrites.length = 0
      await m.display('HELLO', 1, 2, { font: 'tiny' })
      assert.deepEqual(spiWrites.slice(0, 8).map(b => b[1]), tinyAdapter.getMatrix('E'))
      assert.deepEqual(spiWrites.slice(8, 16).map(b => b[3]), tinyAdapter.getMatrix('L'))

      spiWrites.length = 0
      await m.display('HELLO', { start: 3, length: 2, font: 'tiny' })
      assert.deepEqual(spiWrites.slice(0, 8).map(b => b[1]), tinyAdapter.getMatrix('L'))
      assert.deepEqual(spiWrites.slice(8, 16).map(b => b[3]), tinyAdapter.getMatrix('O'))

      spiWrites.length = 0
      await m.display('HELLO', 3, { font: 'tiny' })
      assert.deepEqual(spiWrites.slice(0, 8).map(b => b[1]), tinyAdapter.getMatrix('L'))
      assert.deepEqual(spiWrites.slice(8, 16).map(b => b[3]), tinyAdapter.getMatrix('O'))
    })

    it('validates arguments and options for letter() and display()', async () => {
      const m = new Max7219({ controllerCount: 2 })

      // letter() validation
      await assert.rejects(async () => m.letter(undefined, 'A'), TypeError)
      await assert.rejects(async () => m.letter('0', 'A'), TypeError)
      await assert.rejects(async () => m.letter(2, 'A'), RangeError)
      await assert.rejects(async () => m.letter(0, NaN), TypeError)
      await assert.rejects(async () => m.letter(0, Infinity), TypeError)
      await assert.rejects(async () => m.letter(0, -Infinity), TypeError)
      await assert.rejects(async () => m.letter(0, null), TypeError)
      await assert.rejects(async () => m.letter(0, true), TypeError)
      await assert.rejects(async () => m.letter(0, {}), TypeError)
      await assert.rejects(async () => m.letter(0, 'A', null), TypeError)
      await assert.rejects(async () => m.letter(0, 'A', []), TypeError)
      await assert.rejects(async () => m.letter(0, 'A', { lsbFirst: 'true' }), TypeError)
      await assert.rejects(async () => m.letter(0, 'A', { transform: 'bad' }), TypeError)

      // display() validation
      await assert.rejects(() => m.display(123), TypeError)
      await assert.rejects(() => m.display('HI', { start: '0' }), TypeError)
      await assert.rejects(() => m.display('HI', { start: 1.5 }), TypeError)
      await assert.rejects(() => m.display('HI', { start: -1 }), RangeError)
      await assert.rejects(() => m.display('HI', { length: '2' }), TypeError)
      await assert.rejects(() => m.display('HI', { length: 1.5 }), TypeError)
      await assert.rejects(() => m.display('HI', { length: -2 }), RangeError)
      await assert.rejects(() => m.display('HI', 0, 2, null), TypeError)
      await assert.rejects(() => m.display('HI', 0, 2, []), TypeError)
      await assert.rejects(() => m.display('HI', { lsbFirst: 1 }), TypeError)
      await assert.rejects(() => m.display('HI', { bypassTransform: 'false' }), TypeError)
      await assert.rejects(() => m.display('HI', { bypassControllerTransform: null }), TypeError)
      await assert.rejects(() => m.display('HI', { transform: {} }), TypeError)
    })
  })

  describe('set(), _installMatrix(), and static helpers', () => {
    it('supports serialized inputs, default options, lsbFirst, transform pipeline bypass flags, and static helpers', async () => {
      assert.deepEqual(Max7219.emptyMatrix(), [0, 0, 0, 0, 0, 0, 0, 0])
      assert.equal(Max7219.emptyMatrixBigInt(), 0n)
      assert.equal(Max7219.convertToBigInt(0x0102030405060708n), 0x0102030405060708n)

      assert.equal(Max7219.convertToBigInt('0x4080001008010004'), 0x4080001008010004n)
      assert.equal(Max7219.convertToBigInt('0x4080001008010004n'), 0x4080001008010004n)
      assert.throws(() => Max7219.convertToBigInt('4080001008010004'), TypeError)
      assert.throws(() => Max7219.convertToBigInt('4080001008010004n'), TypeError)
      assert.throws(() => Max7219.convertToBigInt(12345), TypeError)

      const m = new Max7219({
        controllerCount: 2,
        transform: Transforms.flipVertical,
        controllerTransforms: { 0: Transforms.flipHorizontal }
      })

      await m._installMatrix(0, 0n)
      await m._installMatrix(0, 0n, {})
      await m.set(0, 0n)
      await m.set(0, 0n, {})

      spiWrites.length = 0
      await m.set(0, '0x0100000000000000n', {
        bypassControllerTransform: true,
        bypassTransform: true
      })
      assert.deepEqual(spiWrites.map(b => b[1]), [0x01, 0, 0, 0, 0, 0, 0, 0])

      spiWrites.length = 0
      await m.set(0, 0x0000000000004080n, {
        bypassControllerTransform: true,
        bypassTransform: true,
        lsbFirst: true
      })
      assert.deepEqual(spiWrites.map(b => b[1]), [0x80, 0x40, 0, 0, 0, 0, 0, 0])

      spiWrites.length = 0
      await m.set(0, [0x01, 0, 0, 0, 0, 0, 0, 0], {
        transform: Transforms.identity
      })
      assert.deepEqual(spiWrites.map(b => b[1]), [0, 0, 0, 0, 0, 0, 0, 0x80])

      spiWrites.length = 0
      await m.set(1, '0x0100000000000000')
      assert.deepEqual(spiWrites.map(b => b[3]), [0, 0, 0, 0, 0, 0, 0, 0x01])

      spiWrites.length = 0
      await m._installMatrix(0, -1n)
      assert.deepEqual(spiWrites.map(b => b[1]), [0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF])

      assert.throws(() => m.set(0, 12345), TypeError)
    })

    it('validates options for set() and _installMatrix()', async () => {
      const m = new Max7219({ controllerCount: 1 })

      // set() options
      assert.throws(() => m.set(0, 0n, null), TypeError)
      assert.throws(() => m.set(0, 0n, []), TypeError)
      assert.throws(() => m.set(0, 0n, { lsbFirst: 1 }), TypeError)
      assert.throws(() => m.set(0, 0n, { bypassControllerTransform: 'true' }), TypeError)
      assert.throws(() => m.set(0, 0n, { bypassTransform: 0 }), TypeError)
      assert.throws(() => m.set(0, 0n, { transform: 'invalid' }), TypeError)

      // _installMatrix() options
      await assert.rejects(() => m._installMatrix(0, 0n, null), TypeError)
      await assert.rejects(() => m._installMatrix(0, 0n, []), TypeError)
      await assert.rejects(() => m._installMatrix(0, 0n, { lsbFirst: 'false' }), TypeError)
    })

    it('throws TypeError if detectAndParseBitboard returns a non-BigInt board', () => {
      const bb = require('../../lib/bitboard8x8')
      const maxPath = require.resolve('../../lib/max7219')
      const origDetect = bb.detectAndParseBitboard

      bb.detectAndParseBitboard = () => ({ format: 'mock', board: 'not-a-bigint' })
      delete require.cache[maxPath]

      Module._load = function (request, parent, isMain) {
        if (request === 'pi-spi') return mockSpi
        return origLoad.apply(this, arguments)
      }

      try {
        const FreshMax7219 = require('../../lib/max7219')
        const m = new FreshMax7219({ controllerCount: 1 })
        assert.throws(() => FreshMax7219.convertToBigInt('mock-input'), /Matrix must be represented as a BigInt/)
        assert.throws(() => m.set(0, 'mock-input'), /Matrix must be represented as a BigInt/)
      } finally {
        Module._load = origLoad
        bb.detectAndParseBitboard = origDetect
        delete require.cache[maxPath]
      }
    })
  })

  describe('buildTextBoards() & scroll()', () => {
    it('supports numeric loop pass counts and validates loop option', async () => {
      const m = new Max7219({ controllerCount: 1 })

      // loop: 3 executes 3 passes (9 frames per pass = 27 frames total), replaying memoized frames on passes 1 & 2
      await m.scroll('A', { scrollIn: false, loop: 3, speed: 0 })
      const frames = decodeFrames(spiWrites, 1)
      assert.equal(frames.length, 27)
      assert.deepEqual(frames[0][0], frames[9][0])
      assert.deepEqual(frames[0][0], frames[18][0])

      // loop: 1 executes a single pass without memoizing
      spiWrites.length = 0
      await m.scroll('A', { scrollIn: false, loop: 1, speed: 0 })
      assert.equal(decodeFrames(spiWrites, 1).length, 9)

      // Invalid loop values throw RangeError
      await assert.rejects(() => m.scroll('A', { loop: 0 }), RangeError)
      await assert.rejects(() => m.scroll('A', { loop: -2 }), RangeError)
      await assert.rejects(() => m.scroll('A', { loop: 1.5 }), RangeError)
      await assert.rejects(() => m.scroll('A', { loop: 'yes' }), RangeError)
    })

    it('converts text into BigInt bitboards with optional glyphTransform and font override', () => {
      const m = new Max7219({ controllerCount: 1, font: 'sinclair' })
      const sinclairA = rowsToBigIntMSB(m._fontAdapter.getMatrix('A'))
      const tinyA = rowsToBigIntMSB(Max7219.createFontAdapter('tiny').getMatrix('A'))

      assert.deepEqual(m.buildTextBoards('A'), [sinclairA])
      assert.deepEqual(m.buildTextBoards('A', {}), [sinclairA])
      assert.deepEqual(m.buildTextBoards('A', { font: 'tiny' }), [tinyA])
      assert.deepEqual(
        m.buildTextBoards('A', { glyphTransform: Transforms.flipHorizontal }),
        [Transforms.flipHorizontal.apply(sinclairA)]
      )
      assert.throws(() => m.buildTextBoards(123), TypeError)
      assert.throws(() => m.buildTextBoards('A', null), TypeError)
      assert.throws(() => m.buildTextBoards('A', []), TypeError)
      assert.throws(() => m.buildTextBoards('A', { glyphTransform: 'bad' }), TypeError)
      assert.throws(() => m.buildTextBoards('A', { glyphTransform: {} }), TypeError)
    })

    it('validates types and bounds for all scroll() options', async () => {
      const m = new Max7219({ controllerCount: 1 })

      // options container
      await assert.rejects(() => m.scroll('A', null), TypeError)
      await assert.rejects(() => m.scroll('A', []), TypeError)

      // speed
      await assert.rejects(() => m.scroll('A', { speed: '100' }), TypeError)
      await assert.rejects(() => m.scroll('A', { speed: NaN }), TypeError)
      await assert.rejects(() => m.scroll('A', { speed: Infinity }), TypeError)
      await assert.rejects(() => m.scroll('A', { speed: -10 }), RangeError)

      // scrollIn & scrollOut
      await assert.rejects(() => m.scroll('A', { scrollIn: 'false' }), TypeError)
      await assert.rejects(() => m.scroll('A', { scrollIn: 1 }), TypeError)
      await assert.rejects(() => m.scroll('A', { scrollIn: null }), TypeError)
      await assert.rejects(() => m.scroll('A', { scrollOut: 'false' }), TypeError)
      await assert.rejects(() => m.scroll('A', { scrollOut: 0 }), TypeError)
      await assert.rejects(() => m.scroll('A', { scrollOut: null }), TypeError)

      // scrollIncrement
      await assert.rejects(() => m.scroll('A', { scrollIncrement: '1' }), TypeError)
      await assert.rejects(() => m.scroll('A', { scrollIncrement: NaN }), TypeError)
      await assert.rejects(() => m.scroll('A', { scrollIncrement: Infinity }), TypeError)

      // boolean render flags
      await assert.rejects(() => m.scroll('A', { lsbFirst: 1 }), TypeError)
      await assert.rejects(() => m.scroll('A', { bypassControllerTransform: 'true' }), TypeError)
      await assert.rejects(() => m.scroll('A', { bypassTransform: null }), TypeError)

      // transforms
      await assert.rejects(() => m.scroll('A', { glyphTransform: 'bad' }), TypeError)
      await assert.rejects(() => m.scroll('A', { glyphTransform: {} }), TypeError)
      await assert.rejects(() => m.scroll('A', { transform: 'bad' }), TypeError)
      await assert.rejects(() => m.scroll('A', { transform: {} }), TypeError)
    })

    it('maps scroll slices in reverse controller order when reverseControllerOrder is true', async () => {
      const m = new Max7219({
        controllerCount: 2,
        reverseControllerOrder: true,
        font: 'sinclair'
      })
      const matA = m._fontAdapter.getMatrix('A')
      const matB = m._fontAdapter.getMatrix('B')

      await m.scroll('AB', {
        scrollIn: false,
        loop: false,
        speed: 0
      })

      const frames = decodeFrames(spiWrites, 2)
      assert.deepEqual(frames[0][0], matB)
      assert.deepEqual(frames[0][1], matA)
    })

    it('scrolls arrays of custom BigInt sprites and mixed buildTextBoards() + sprite arrays', async () => {
      const m = new Max7219({ controllerCount: 2, font: 'sinclair' })
      const heartSprite = 0x0066FFFF7E3C1800n
      const smileSprite = 0x3C42A581A599423Cn

      await m.scroll([heartSprite, smileSprite], {
        scrollIn: false,
        loop: false,
        speed: 0
      })

      const frames = decodeFrames(spiWrites, 2)
      assert.equal(frames.length, 17)
      assert.equal(rowsToBigIntMSB(frames[0][0]), heartSprite)
      assert.equal(rowsToBigIntMSB(frames[0][1]), smileSprite)

      spiWrites.length = 0
      const mixed = [
        ...m.buildTextBoards('A'),
        heartSprite
      ]
      await m.scroll(mixed, {
        scrollIn: false,
        loop: false,
        speed: 0
      })
      const mixedFrames = decodeFrames(spiWrites, 2)
      assert.equal(mixedFrames.length, 17)
      assert.deepEqual(mixedFrames[0][0], m._fontAdapter.getMatrix('A'))
      assert.equal(rowsToBigIntMSB(mixedFrames[0][1]), heartSprite)

      await assert.rejects(() => m.scroll(12345), TypeError)
    })

    it('batches 8 SPI transfers per frame and supports per-call font override and scrollIn for left scroll', async () => {
      const m = new Max7219({ controllerCount: 2, font: 'sinclair' })
      const defaultAdapter = m._fontAdapter
      const tinyA = Max7219.createFontAdapter('tiny').getMatrix('A')
      const sinclairA = defaultAdapter.getMatrix('A')

      await m.scroll('A', {
        scrollIn: false,
        loop: false,
        speed: 0,
        font: 'tiny'
      })

      assert.strictEqual(m._fontAdapter, defaultAdapter)

      const frames = decodeFrames(spiWrites, 2)
      assert.equal(frames.length, 9)
      assert.deepEqual(frames[0][0], tinyA)
      assert.deepEqual(frames[0][1], [0, 0, 0, 0, 0, 0, 0, 0])
      assert.deepEqual(frames[8][0], [0, 0, 0, 0, 0, 0, 0, 0])

      spiWrites.length = 0
      await m.scroll('A', {
        scrollIn: true,
        loop: false,
        speed: 0
      })
      const scrollInFrames = decodeFrames(spiWrites, 2)
      assert.equal(scrollInFrames.length, 25)
      assert.deepEqual(scrollInFrames[0][0], [0, 0, 0, 0, 0, 0, 0, 0])
      assert.deepEqual(scrollInFrames[16][0], sinclairA)
    })

    it('supports scrollOut: false for left and right directions without clearing the final frame', async () => {
      const m = new Max7219({ controllerCount: 2, font: 'sinclair' })
      const matA = m._fontAdapter.getMatrix('A')
      const matB = m._fontAdapter.getMatrix('B')
      const matC = m._fontAdapter.getMatrix('C')

      // Left scroll: 'ABC' across 2 controllers (16px).
      // Starts showing 'AB' (pos=16), shifts 8px to stop at 'BC' (pos=24) -> 9 frames total
      await m.scroll('ABC', {
        scrollIn: false,
        scrollOut: false,
        loop: false,
        speed: 0
      })

      const leftFrames = decodeFrames(spiWrites, 2)
      assert.equal(leftFrames.length, 9)
      assert.deepEqual(leftFrames[0][0], matA)
      assert.deepEqual(leftFrames[0][1], matB)
      assert.deepEqual(leftFrames[8][0], matB)
      assert.deepEqual(leftFrames[8][1], matC)

      // Right scroll: 'ABC' across 2 controllers (16px).
      // Starts showing 'BC' (pos=24), shifts 8px right to stop at 'AB' (pos=16) -> 9 frames total
      spiWrites.length = 0
      await m.scroll('ABC', {
        scrollIn: false,
        scrollOut: false,
        direction: 'right',
        loop: false,
        speed: 0
      })

      const rightFrames = decodeFrames(spiWrites, 2)
      assert.equal(rightFrames.length, 9)
      assert.deepEqual(rightFrames[0][0], matB)
      assert.deepEqual(rightFrames[0][1], matC)
      assert.deepEqual(rightFrames[8][0], matA)
      assert.deepEqual(rightFrames[8][1], matB)

      // Short text (1 char on 2 controllers) with scrollIn: false, scrollOut: false renders 1 frame
      spiWrites.length = 0
      await m.scroll('A', {
        scrollIn: false,
        scrollOut: false,
        loop: false,
        speed: 0
      })
      const shortFrames = decodeFrames(spiWrites, 2)
      assert.equal(shortFrames.length, 1)
      assert.deepEqual(shortFrames[0][0], matA)
    })

    it('snaps final frame to exact endPos when scrollIncrement > 1 does not evenly divide scroll distance', async () => {
      const m = new Max7219({ controllerCount: 2, font: 'sinclair' })
      const matA = m._fontAdapter.getMatrix('A')
      const matB = m._fontAdapter.getMatrix('B')
      const matC = m._fontAdapter.getMatrix('C')
      const blank = [0, 0, 0, 0, 0, 0, 0, 0]

      // 1) scrollOut: false (left): pos 16 -> 24, increment 3 -> visits 16, 19, 22, snaps to 24 (4 frames)
      await m.scroll('ABC', {
        scrollIn: false,
        scrollOut: false,
        scrollIncrement: 3,
        loop: false,
        speed: 0
      })

      const leftKeepFrames = decodeFrames(spiWrites, 2)
      assert.equal(leftKeepFrames.length, 4)
      assert.deepEqual(leftKeepFrames[0][0], matA)
      assert.deepEqual(leftKeepFrames[0][1], matB)
      assert.deepEqual(leftKeepFrames[3][0], matB)
      assert.deepEqual(leftKeepFrames[3][1], matC)

      // 2) scrollOut: false (right) with loop: 2: pos 24 -> 16, increment 3 -> visits 24, 21, 18, snaps to 16 (4 frames * 2 passes)
      spiWrites.length = 0
      await m.scroll('ABC', {
        scrollIn: false,
        scrollOut: false,
        direction: 'right',
        scrollIncrement: 3,
        loop: 2,
        speed: 0
      })

      const rightKeepFrames = decodeFrames(spiWrites, 2)
      assert.equal(rightKeepFrames.length, 8)
      assert.deepEqual(rightKeepFrames[0][0], matB)
      assert.deepEqual(rightKeepFrames[3][0], matA)
      assert.deepEqual(rightKeepFrames[4][0], matB)
      assert.deepEqual(rightKeepFrames[7][0], matA)

      // 3) scrollOut: true (left): pos 16 -> 40 (distance 24) with increment 5 -> visits 16, 21, 26, 31, 36, snaps to 40 (6 blank-ending frames)
      spiWrites.length = 0
      await m.scroll('ABC', {
        scrollIn: false,
        scrollOut: true,
        scrollIncrement: 5,
        loop: false,
        speed: 0
      })

      const leftClearFrames = decodeFrames(spiWrites, 2)
      assert.equal(leftClearFrames.length, 6)
      assert.deepEqual(leftClearFrames[5][0], blank)
      assert.deepEqual(leftClearFrames[5][1], blank)
    })

    it('supports right direction, glyphTransform, controllerOrder, controllerTransforms, bypass flags, and validates direction', async () => {
      const m = new Max7219({
        controllerCount: 2,
        controllerOrder: [1, 0],
        controllerTransforms: { 0: Transforms.flipVertical },
        transform: Transforms.identity
      })

      await m.scroll('AB', {
        scrollIn: true,
        loop: false,
        speed: 0,
        direction: 'right',
        glyphTransform: new TransformBuilder().build(),
        transform: Transforms.identity,
        bypassControllerTransform: false,
        bypassTransform: false
      })

      const frames = decodeFrames(spiWrites, 2)
      assert.equal(frames.length, 33)
      assert.deepEqual(frames[frames.length - 1][0], [0, 0, 0, 0, 0, 0, 0, 0])
      assert.deepEqual(frames[frames.length - 1][1], [0, 0, 0, 0, 0, 0, 0, 0])

      spiWrites.length = 0
      await m.scroll('A', {
        scrollIn: false,
        loop: false,
        speed: 0,
        direction: 'right',
        bypassControllerTransform: true,
        bypassTransform: true
      })
      const rightNoScrollInFrames = decodeFrames(spiWrites, 2)
      assert.equal(rightNoScrollInFrames.length, 17)

      spiWrites.length = 0
      const mLinear = new Max7219({ controllerCount: 2, font: 'sinclair' })
      await mLinear.scroll('ABCD', {
        scrollIn: false,
        loop: false,
        speed: 0,
        direction: 'right'
      })
      const multiRightFrames = decodeFrames(spiWrites, 2)
      assert.equal(multiRightFrames.length, 33)
      assert.deepEqual(multiRightFrames[0][0], mLinear._fontAdapter.getMatrix('C'))
      assert.deepEqual(multiRightFrames[0][1], mLinear._fontAdapter.getMatrix('D'))
      assert.deepEqual(multiRightFrames[32][0], [0, 0, 0, 0, 0, 0, 0, 0])
      assert.deepEqual(multiRightFrames[32][1], [0, 0, 0, 0, 0, 0, 0, 0])

      await assert.rejects(() => m.scroll('A', { direction: 'up' }), RangeError)
    })

    it('memoizes frames on pass 0 when loop is true and replays on subsequent passes', async () => {
      const m = new Max7219({ controllerCount: 1, font: 'sinclair' })
      const sinclairA = m._fontAdapter.getMatrix('A')

      let frameCount = 0
      const origWriteFrame = m._writeFrame.bind(m)
      m._writeFrame = async function (boards, lsbFirst) {
        frameCount++
        if (frameCount > 18) {
          throw new Error('STOP_LOOP')
        }
        return origWriteFrame(boards, lsbFirst)
      }

      await assert.rejects(
        () => m.scroll('A', { scrollIn: false, loop: true, speed: 0 }),
        /STOP_LOOP/
      )

      const frames = decodeFrames(spiWrites, 1)
      assert.equal(frames.length, 18)
      assert.deepEqual(frames[0][0], sinclairA)
      assert.deepEqual(frames[9][0], sinclairA)
    })

    it('clamps non-positive scrollIncrement to 1, supports lsbFirst in _writeFrame, and rejects on SPI write error', async () => {
      const m = new Max7219({ controllerCount: 1 })
      const sinclairA = m._fontAdapter.getMatrix('A')

      await m.scroll('A', {
        scrollIn: false,
        loop: false,
        speed: 0,
        scrollIncrement: 0,
        lsbFirst: true
      })

      const frames = decodeFrames(spiWrites, 1)
      assert.equal(frames.length, 9)
      assert.deepEqual(frames[0][0], sinclairA.slice().reverse())

      spiNextError = new Error('Scroll SPI write error')
      await assert.rejects(
        () => m.scroll('A', { scrollIn: false, loop: false, speed: 0 }),
        /Scroll SPI write error/
      )
    })
  })
})
