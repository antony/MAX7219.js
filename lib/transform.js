'use strict'
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const bb = require('./bitboard8x8')

/**
 * Normalizes a rotation angle in degrees to `[0, 90, 180, 270]`.
 *
 * @param {number} rotate - Rotation angle in degrees (must be 0 or a multiple of 90).
 * @returns {0|90|180|270} Normalized clockwise rotation angle.
 * @throws {TypeError} If `rotate` is not a finite number.
 * @throws {RangeError} If `rotate` is not a multiple of 90.
 */
function normalizeRotate(rotate) {
  if (typeof rotate !== 'number' || !Number.isFinite(rotate)) {
    throw new TypeError(`Rotate must be a finite number, received ${rotate}`)
  }
  if ((rotate % 90) !== 0) {
    throw new RangeError(`Rotate must be 0 or a multiple of 90. rotate:${rotate}`)
  }
  let normalized = rotate % 360
  if (normalized < 0) {
    normalized += 360
  }
  return normalized === 0 ? 0 : normalized
}

const TRANSFORM_SECRET_TOKEN = Symbol('TransformSecret')

const TRANSFORM_OPERATIONS = Object.freeze({
  '0':              (bigInt) => bigInt,
  '90':             (bigInt) => bb.rotate90ClockwiseBigInt(bigInt),
  '180':            (bigInt) => bb.rotate180BigInt(bigInt),
  '270':            (bigInt) => bb.rotate90CounterClockwiseBigInt(bigInt),
  '-90':            (bigInt) => bb.rotate90CounterClockwiseBigInt(bigInt),
  '-180':           (bigInt) => bb.rotate180BigInt(bigInt),
  '-270':           (bigInt) => bb.rotate90ClockwiseBigInt(bigInt),
  'flipVertical':   (bigInt) => bb.flipVerticalBigInt(bigInt),
  'flipHorizontal': (bigInt) => bb.flipHorizontalBigInt(bigInt),
  'flipBoth':       (bigInt) => bb.flipBothBigInt(bigInt)
})

/**
 * Immutable pipeline of 64-bit bitboard transformations compatible with `Max7219`.
 */
class Transform {
  /**
   * Creates a new immutable `Transform` instance.
   * Private constructor; use `TransformBuilder` or `Transforms` presets instead.
   *
   * @private
   * @param {Array<{ key: string, transformer: function(bigint): bigint }>} operations - Ordered list of transformation steps.
   * @param {symbol} token - Private construction guard symbol.
   * @throws {TypeError} If invoked directly outside `TransformBuilder`.
   */
  constructor(operations, token) {
    if (token !== TRANSFORM_SECRET_TOKEN) {
      throw new TypeError('Transform constructor is private. Use TransformBuilder instead.')
    }
    this._operations = Object.freeze(operations.map(op => Object.freeze({ ...op })))
    Object.freeze(this)
  }

  /**
   * Applies all configured transformations sequentially to a 64-bit bitboard.
   *
   * @param {bigint} bigInt - Input 64-bit bitboard.
   * @returns {bigint} Transformed 64-bit bitboard.
   */
  apply(bigInt) {
    const ops = this._operations
    for (let i = 0, l = ops.length; i < l; i++) {
      bigInt = ops[i].transformer(bigInt)
    }
    return bigInt
  }
}

/**
 * Fluent builder for constructing immutable `Transform` pipelines.
 */
class TransformBuilder {
  /**
   * Creates an empty `TransformBuilder`.
   */
  constructor() {
    this._operations = []
  }

  /**
   * Clears all queued transformation steps from the builder.
   *
   * @returns {this}
   */
  reset() {
    this._operations = []
    return this
  }

  /**
   * Appends a named operation from `TRANSFORM_OPERATIONS` to the builder queue.
   *
   * @private
   * @param {string} key - Operation lookup key.
   * @returns {this}
   */
  _addOperation(key) {
    const transformer = TRANSFORM_OPERATIONS[key]
    if (key && transformer) {
      this._operations.push({ key, transformer })
    }
    return this
  }

  /**
   * Queues a rotation by any multiple of 90 degrees (`0`, `90`, `180`, `270`, `-90`, etc.).
   *
   * @param {number} degrees - Rotation angle in degrees.
   * @returns {this}
   * @throws {TypeError|RangeError} If `degrees` is not a valid multiple of 90.
   */
  rotate(degrees) {
    const normalized = normalizeRotate(degrees)
    return this._addOperation(String(normalized))
  }

  /**
   * Queues a 180-degree rotation.
   *
   * @returns {this}
   */
  rotate180() {
    return this._addOperation('180')
  }

  /**
   * Queues a 90-degree clockwise rotation.
   *
   * @returns {this}
   */
  clockwise90() {
    return this._addOperation('90')
  }

  /**
   * Queues a 180-degree clockwise rotation.
   *
   * @returns {this}
   */
  clockwise180() {
    return this._addOperation('180')
  }

  /**
   * Queues a 270-degree clockwise rotation (equivalent to 90 degrees counter-clockwise).
   *
   * @returns {this}
   */
  clockwise270() {
    return this._addOperation('270')
  }

  /**
   * Queues a 90-degree counter-clockwise rotation (equivalent to 270 degrees clockwise).
   *
   * @returns {this}
   */
  counterClockwise90() {
    return this._addOperation('-90')
  }

  /**
   * Queues a 180-degree counter-clockwise rotation.
   *
   * @returns {this}
   */
  counterClockwise180() {
    return this._addOperation('-180')
  }

  /**
   * Queues a 270-degree counter-clockwise rotation (equivalent to 90 degrees clockwise).
   *
   * @returns {this}
   */
  counterClockwise270() {
    return this._addOperation('-270')
  }

  /**
   * Queues a vertical reflection (flips top-to-bottom across the horizontal axis).
   *
   * @returns {this}
   */
  flipVertical() {
    return this._addOperation('flipVertical')
  }

  /**
   * Queues a horizontal reflection (flips left-to-right across the vertical axis).
   *
   * @returns {this}
   */
  flipHorizontal() {
    return this._addOperation('flipHorizontal')
  }

  /**
   * Queues both a horizontal and vertical reflection (equivalent to a 180-degree rotation).
   *
   * @returns {this}
   */
  flipBoth() {
    return this._addOperation('flipBoth')
  }

  /**
   * Builds an immutable `Transform` instance from the queued transformation steps.
   *
   * @returns {Transform}
   */
  build() {
    return new Transform([...this._operations], TRANSFORM_SECRET_TOKEN)
  }
}

const identity           = new TransformBuilder().build()
const clockwise90        = new TransformBuilder().clockwise90().build()
const rotate180          = new TransformBuilder().rotate180().build()
const counterClockwise90 = new TransformBuilder().counterClockwise90().build()
const flipHorizontal     = new TransformBuilder().flipHorizontal().build()
const flipVertical       = new TransformBuilder().flipVertical().build()
const flipBoth           = new TransformBuilder().flipBoth().build()

/**
 * Pre-built, frozen `Transform` singletons for common 8x8 matrix orientations.
 * `rotate90` aliases `clockwise90`, and `rotate270` aliases `counterClockwise90`.
 *
 * @readonly
 */
const Transforms = Object.freeze({
  identity,
  clockwise90,
  rotate90: clockwise90,
  rotate180,
  counterClockwise90,
  rotate270: counterClockwise90,
  flipHorizontal,
  flipVertical,
  flipBoth
})

module.exports = {
  Transform,
  TransformBuilder,
  Transforms,
  normalizeRotate
}
