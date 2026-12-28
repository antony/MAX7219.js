'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { Transform, TransformBuilder, Transforms, normalizeRotate } = require('../../lib/transform')
const bb = require('../../lib/bitboard8x8')

describe('transform', () => {
  const L_BOARD = 0x8080E00000000000n

  describe('normalizeRotate()', () => {
    it('normalizes positive, negative, and multi-turn multiples of 90 to [0, 90, 180, 270]', () => {
      assert.equal(normalizeRotate(0), 0)
      assert.equal(normalizeRotate(-0), 0)
      assert.equal(normalizeRotate(90), 90)
      assert.equal(normalizeRotate(180), 180)
      assert.equal(normalizeRotate(270), 270)
      assert.equal(normalizeRotate(360), 0)
      assert.equal(normalizeRotate(450), 90)
      assert.equal(normalizeRotate(-90), 270)
      assert.equal(normalizeRotate(-180), 180)
      assert.equal(normalizeRotate(-270), 90)
      assert.equal(normalizeRotate(-360), 0)
    })

    it('throws on non-multiples of 90 or non-finite values', () => {
      assert.throws(() => normalizeRotate(45), RangeError)
      assert.throws(() => normalizeRotate(-15), RangeError)
      assert.throws(() => normalizeRotate(NaN), TypeError)
      assert.throws(() => normalizeRotate(Infinity), TypeError)
      assert.throws(() => normalizeRotate('90'), TypeError)
    })
  })

  describe('Transform & TransformBuilder', () => {
    it('prevents direct instantiation of Transform without the private symbol token', () => {
      assert.throws(() => new Transform([], Symbol('fake')), TypeError)
      assert.throws(() => new Transform([]), TypeError)
    })

    it('creates frozen immutable Transform instances', () => {
      const t = new TransformBuilder().clockwise90().flipHorizontal().build()
      assert.equal(Object.isFrozen(t), true)
      assert.equal(Object.isFrozen(t._operations), true)
    })

    it('executes queued operations in sequential order and supports reset()', () => {
      const builder = new TransformBuilder()
      const t1 = builder.clockwise90().flipVertical().build()
      assert.equal(t1.apply(L_BOARD), bb.flipVerticalBigInt(bb.rotate90ClockwiseBigInt(L_BOARD)))

      const t2 = builder.reset().counterClockwise90().build()
      assert.equal(t2.apply(L_BOARD), bb.rotate90CounterClockwiseBigInt(L_BOARD))
    })

    it('supports all directional rotation and axis flip methods', () => {
      assert.equal(new TransformBuilder().rotate(0).build().apply(L_BOARD), L_BOARD)
      assert.equal(new TransformBuilder().rotate(360).build().apply(L_BOARD), L_BOARD)
      assert.equal(new TransformBuilder().rotate(90).build().apply(L_BOARD), bb.rotate90ClockwiseBigInt(L_BOARD))
      assert.equal(new TransformBuilder().clockwise180().build().apply(L_BOARD), bb.rotate180BigInt(L_BOARD))
      assert.equal(new TransformBuilder().counterClockwise180().build().apply(L_BOARD), bb.rotate180BigInt(L_BOARD))
      assert.equal(new TransformBuilder().clockwise270().build().apply(L_BOARD), bb.rotate90CounterClockwiseBigInt(L_BOARD))
      assert.equal(new TransformBuilder().counterClockwise270().build().apply(L_BOARD), bb.rotate90ClockwiseBigInt(L_BOARD))
      assert.equal(new TransformBuilder().flipHorizontal().build().apply(L_BOARD), bb.flipHorizontalBigInt(L_BOARD))
      assert.equal(new TransformBuilder().flipVertical().build().apply(L_BOARD), bb.flipVerticalBigInt(L_BOARD))
      assert.equal(new TransformBuilder().flipBoth().build().apply(L_BOARD), bb.flipBothBigInt(L_BOARD))
    })
  })

  describe('Transforms presets', () => {
    it('exposes frozen presets and aliases identical instances for equivalent angles', () => {
      assert.equal(Object.isFrozen(Transforms), true)
      assert.strictEqual(Transforms.rotate90, Transforms.clockwise90)
      assert.strictEqual(Transforms.rotate270, Transforms.counterClockwise90)

      assert.equal(Transforms.identity.apply(L_BOARD), L_BOARD)
      assert.equal(Transforms.clockwise90.apply(L_BOARD), bb.rotate90ClockwiseBigInt(L_BOARD))
      assert.equal(Transforms.rotate180.apply(L_BOARD), bb.rotate180BigInt(L_BOARD))
      assert.equal(Transforms.counterClockwise90.apply(L_BOARD), bb.rotate90CounterClockwiseBigInt(L_BOARD))
      assert.equal(Transforms.flipHorizontal.apply(L_BOARD), bb.flipHorizontalBigInt(L_BOARD))
      assert.equal(Transforms.flipVertical.apply(L_BOARD), bb.flipVerticalBigInt(L_BOARD))
      assert.equal(Transforms.flipBoth.apply(L_BOARD), bb.flipBothBigInt(L_BOARD))
    })
  })
})
