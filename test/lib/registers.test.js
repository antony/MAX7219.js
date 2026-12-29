'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { Registers } = require('../../lib/registers')

describe('Registers', () => {
  it('defines all standard MAX7219 register addresses accurately', () => {
    assert.deepEqual(Registers, {
      NoOp: 0x00,
      Digit0: 0x01,
      Digit1: 0x02,
      Digit2: 0x03,
      Digit3: 0x04,
      Digit4: 0x05,
      Digit5: 0x06,
      Digit6: 0x07,
      Digit7: 0x08,
      DecodeMode: 0x09,
      Intensity: 0x0A,
      ScanLimit: 0x0B,
      Shutdown: 0x0C,
      DisplayTest: 0x0F
    })
  })

  it('contains 14 unique byte register values within [0x00..0x0F] and is frozen', () => {
    assert.equal(Object.isFrozen(Registers), true)
    const values = Object.values(Registers)
    assert.equal(values.length, 14)
    assert.equal(new Set(values).size, 14)
    for (const val of values) {
      assert.equal(typeof val, 'number')
      assert.ok(Number.isInteger(val) && val >= 0x00 && val <= 0x0F)
    }
  })
})
