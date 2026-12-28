'use strict'
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org. */

/**
 * Promisified timer delay helper.
 *
 * @param {number} ms - Duration to pause in milliseconds.
 * @returns {Promise<void>} Resolves after the specified delay.
 */
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

const SPI = require('pi-spi')
const bb = require('./bitboard8x8')
const {
  rowsToBigIntMSB,
  bigIntToNumberRowsMSB,
  detectAndParseBitboard
} = bb

const { createFontAdapter } = require('./fontAdapter')
const { Registers } = require('./registers')

const OFF = 0x00
const ON = 0x01

const DEFAULT_SCROLL_OPTIONS = {
  speed: 100,
  loop: false,
  scrollIn: false,
  scrollOut: true,
  scrollIncrement: 1,
  direction: 'left'
}

const DEFAULT_OPTIONS = {
  device: '/dev/spidev0.0',
  controllerCount: 1,
  transform: null,
  controllerTransforms: null,
  reverseControllerOrder: false,
  controllerOrder: null,
  font: 'sinclair'
}

/**
 * @typedef {import('./transform').Transform} Transform
 */

/**
 * @typedef {import('./fontAdapter').OledFont} OledFont
 */

/**
 * @typedef {import('./fontAdapter').Max7219FontAdapter} Max7219FontAdapter
 */

/**
 * @typedef {import('./fontAdapter').OledFontAdapter} OledFontAdapter
 */

/**
 * @typedef {Object} Max7219MatrixOptions
 * @property {string} [device='/dev/spidev0.0'] - Linux SPI device path.
 * @property {number} [controllerCount=1] - Number of daisy-chained MAX7219 controllers.
 * @property {Transform|null} [transform=null] - Global transform applied to every controller.
 * @property {Object.<number, Transform|null>|Array<Transform|null>|null} [controllerTransforms=null] - Sparse object map or array of per-controller transforms keyed by logical controller index (`0..controllerCount-1`).
 * @property {boolean} [reverseControllerOrder=false] - Shorthand to reverse physical SPI controller addressing order when `controllerOrder` is not provided.
 * @property {number[]|null} [controllerOrder=null] - Explicit mapping from logical controller index `c` to physical SPI chain slot `controllerOrder[c]` (e.g., `[0, 1, 2, 3, 7, 6, 5, 4]` for a 2x4 serpentine grid). Takes precedence over `reverseControllerOrder`.
 * @property {string|OledFont|Max7219FontAdapter|OledFontAdapter} [font='sinclair'] - Built-in font name, compliant oled-font-pack font object, or pre-built font adapter.
 */

/**
 * @typedef {Object} RenderOptions
 * @property {boolean} [lsbFirst=false] - Sends least-significant byte first to Digit0..Digit7.
 * @property {Transform|null} [transform=null] - One-off local transform applied before controller/global transforms.
 * @property {boolean} [bypassControllerTransform=false] - Skips the configured per-controller transform.
 * @property {boolean} [bypassTransform=false] - Skips the configured global module transform.
 * @property {string|OledFont|Max7219FontAdapter|OledFontAdapter|null} [font=null] - Optional per-call font override.
 */

/**
 * @typedef {RenderOptions} DisplayOptions
 * @property {number} [start=0] - Starting character index within the input string.
 * @property {number} [length=-1] - Maximum number of characters to display (-1 displays up to controllerCount).
 */

/**
 * @typedef {RenderOptions} ScrollOptions
 * @property {number} [speed=100] - Delay in milliseconds between scroll frames.
 * @property {boolean|number} [loop=false] - Continuously repeats when `true`, runs once when `false` (or `1`), or repeats `N` passes when given a positive integer.
 * @property {boolean} [scrollIn=false] - Starts with a blank display so text enters smoothly from the edge.
 * @property {boolean} [scrollOut=true] - Scrolls content completely off the display when `true`, or stops once the trailing edge aligns with the display edge when `false`.
 * @property {number} [scrollIncrement=1] - Number of pixel columns shifted per frame.
 * @property {'left'|'right'} [direction='left'] - Horizontal scroll direction across the display.
 * @property {Transform|null} [glyphTransform=null] - Transform applied to each individual 8x8 character glyph prior to concatenation.
 * @property {string|OledFont|Max7219FontAdapter|OledFontAdapter|null} [font=null] - Optional per-call font override for this scroll animation.
 */

/**
 * Validates that a flag value is strictly a boolean.
 *
 * @param {*} value - Value to validate.
 * @param {string} name - Option or parameter name for error reporting.
 * @returns {boolean}
 * @throws {TypeError} If `value` is not a boolean.
 */
function validateBoolean(value, name) {
  if (typeof value !== 'boolean') {
    throw new TypeError(`Invalid ${name} option "${value}". Expected boolean, received ${typeof value}.`)
  }
  return value
}

/**
 * Validates that a transform value is `null`/`undefined` or exposes an `.apply()` function.
 *
 * @param {Transform|null|undefined} transform
 * @returns {Transform|null}
 * @throws {TypeError} If `transform` is defined and does not expose `.apply()`.
 */
function validateTransform(transform) {
  if (transform === null || transform === undefined) {
    return null
  }
  if (typeof transform !== 'object' || typeof transform.apply !== 'function') {
    throw new TypeError('Expected transform to be a Transform instance with an apply() method or null.')
  }
  return transform
}

/**
 * Validates standard rendering options (`lsbFirst`, `transform`, `bypassControllerTransform`, `bypassTransform`).
 *
 * @param {Object} [options={}]
 * @returns {{ lsbFirst: boolean, transform: Transform|null, bypassControllerTransform: boolean, bypassTransform: boolean }}
 * @throws {TypeError} If any flag is not a boolean or `transform` is invalid.
 */
function validateRenderOptions({
  lsbFirst = false,
  transform = null,
  bypassControllerTransform = false,
  bypassTransform = false
} = {}) {
  return {
    lsbFirst: validateBoolean(lsbFirst, 'lsbFirst'),
    transform: validateTransform(transform),
    bypassControllerTransform: validateBoolean(bypassControllerTransform, 'bypassControllerTransform'),
    bypassTransform: validateBoolean(bypassTransform, 'bypassTransform')
  }
}

/**
 * Builds a single flat `Uint8Array` containing `[leadPad | textBytes | trailPad]`
 * from either a text string or an array of 64-bit BigInt / matrix boards,
 * with optional per-glyph transforms applied.
 *
 * @param {string|Array<bigint|string|Array>} textOrBoards - Text string or array of bitboards/matrices.
 * @param {number} totalPixels - Total display width in pixels (`controllerCount * 8`) used for leading/trailing padding.
 * @param {Transform|null} glyphTransform - Optional transform applied to each individual 8x8 glyph/board.
 * @param {Max7219FontAdapter|OledFontAdapter} fontAdapter - Font adapter to rasterize strings with.
 * @returns {{ stream: Uint8Array, textByteLen: number }} Padded byte stream and byte length of the rasterized items.
 * @throws {TypeError} If `textOrBoards` is neither a string nor an array.
 */
function buildScrollStream(textOrBoards, totalPixels, glyphTransform, fontAdapter) {
  const matrixSize = 8
  const isArrayInput = Array.isArray(textOrBoards)

  if (!isArrayInput && typeof textOrBoards !== 'string') {
    throw new TypeError(`Expected scroll content to be a string or an array of bitboards, received ${typeof textOrBoards}`)
  }

  const items = isArrayInput ? textOrBoards : textOrBoards.split('')
  const textByteLen = items.length * matrixSize
  const stream = new Uint8Array(totalPixels + textByteLen + totalPixels)

  let writeOffset = totalPixels
  for (let i = 0; i < items.length; i++) {
    let bigInt = isArrayInput
      ? Max7219.convertToBigInt(items[i])
      : rowsToBigIntMSB(fontAdapter.getMatrix(items[i]))

    if (glyphTransform) {
      bigInt = glyphTransform.apply(bigInt)
    }

    const rows = bigIntToNumberRowsMSB(bigInt)
    for (let r = 0; r < matrixSize; r++) {
      stream[writeOffset++] = rows[r]
    }
  }

  return { stream, textByteLen }
}

/**
 * Driver for daisy-chained 8x8 MAX7219 LED matrix displays over SPI using 64-bit BigInt bitboards.
 */
class Max7219 {
  /**
   * Initializes the SPI interface, controller buffers, controller ordering map, transforms, and font adapter.
   *
   * @param {Max7219MatrixOptions} [options={}] - Configuration options for the MAX7219 display chain.
   * @throws {RangeError} If `controllerCount` is not a positive integer.
   */
  constructor(options = {}) {
    const config = Object.assign({}, DEFAULT_OPTIONS, options)

    if (!Number.isInteger(config.controllerCount) || config.controllerCount < 1) {
      throw new RangeError(`Expected controllerCount to be a positive integer, received ${config.controllerCount}`)
    }

    this._spi = SPI.initialize(config.device)
    this._controllerCount = config.controllerCount
    this._buffer = Buffer.alloc(config.controllerCount * 2)
    this._reverseControllerOrder = Boolean(config.reverseControllerOrder)
    this._controllerOrder = this._installControllerOrder(config.controllerOrder)
    this._transform = validateTransform(config.transform)
    this._controllerTransforms = this._installControllerTransforms(config.controllerTransforms)
    this._fontAdapter = null
    this.installFont(config.font)
  }

  /**
   * Validates that a given controller index is an integer within `[0, controllerCount - 1]` when defined.
   *
   * @private
   * @param {number} [controller] - Zero-based controller index (ignored if undefined).
   * @throws {TypeError} If `controller` is defined and is not an integer.
   * @throws {RangeError} If `controller` is out of bounds.
   */
  _validateController(controller) {
    if (controller === undefined) {
      return
    }
    if (!Number.isInteger(controller)) {
      throw new TypeError(`Controller index must be an integer, received ${typeof controller}`)
    }
    if (controller < 0 || controller > (this._controllerCount - 1)) {
      throw new RangeError(`Attempting to address a non-existent controller.  controllerCount:${this._controllerCount} controller:${controller}`)
    }
  }

  /**
   * Resolves a per-call font override (font name, oled-font-pack object, or prebuilt adapter)
   * or falls back to `this._fontAdapter`.
   *
   * @private
   * @param {string|OledFont|Max7219FontAdapter|OledFontAdapter|null} [font]
   * @returns {Max7219FontAdapter|OledFontAdapter}
   */
  _resolveFontAdapter(font) { return font ? Max7219.createFontAdapter(font) : this._fontAdapter  }

  /**
   * Validates and normalizes `controllerOrder` if provided.
   * Each entry `controllerOrder[logicalIndex]` specifies the zero-based physical SPI slot `[0..controllerCount-1]`.
   *
   * @private
   * @param {number[]|null|undefined} order - Permutation array or `null`/`undefined`.
   * @returns {number[]|null} Validated physical slot lookup array, or `null` to fall back to `reverseControllerOrder`.
   * @throws {TypeError} If `order` is not an array or `null`/`undefined`.
   * @throws {RangeError} If `order` length does not match `controllerCount`, contains out-of-range indices, or contains duplicates.
   */
  _installControllerOrder(order) {
    if (order === null || order === undefined) {
      return null
    }
    if (!Array.isArray(order)) {
      throw new TypeError(`Expected controllerOrder to be an array of indices, received ${typeof order}`)
    }
    const count = this._controllerCount
    if (order.length !== count) {
      throw new RangeError(`Expected controllerOrder length (${order.length}) to match controllerCount (${count})`)
    }
    const seen = new Set()
    for (let i = 0; i < count; i++) {
      const slot = order[i]
      if (!Number.isInteger(slot) || slot < 0 || slot >= count) {
        throw new RangeError(`Invalid physical controller slot ${slot} at controllerOrder[${i}]; expected integer in [0..${count - 1}]`)
      }
      if (seen.has(slot)) {
        throw new RangeError(`Duplicate physical controller slot ${slot} in controllerOrder`)
      }
      seen.add(slot)
    }
    return order.slice()
  }

  /**
   * Resolves a logical controller index to its physical SPI chain slot, honoring `controllerOrder` first
   * and falling back to `reverseControllerOrder`.
   *
   * @private
   * @param {number} controller - Logical zero-based controller index.
   * @returns {number} Physical SPI chain slot index.
   */
  _resolvePhysicalSlot(controller) {
    if (this._controllerOrder) {
      return this._controllerOrder[controller]
    }
    return this._reverseControllerOrder ? this._controllerCount - 1 - controller : controller
  }

  /**
   * Validates and normalizes the per-controller transform map (`{ [controllerIndex]: Transform }`) or array
   * into an internal array indexed by logical controller `[0..controllerCount-1]`.
   *
   * @private
   * @param {Object.<number, Transform|null>|Array<Transform|null>|null|undefined} input - Transform mapping or array.
   * @returns {Array<Transform|null>} Fixed-length array of controller transforms.
   * @throws {TypeError} If `input` is not a plain object, array, or `null`/`undefined`, or contains invalid transforms.
   * @throws {RangeError} If any index is out of `[0..controllerCount-1]` or an input array exceeds `controllerCount`.
   */
  _installControllerTransforms(input) {
    const activeControllerTransforms = new Array(this._controllerCount).fill(null)

    if (input === null || input === undefined) {
      return activeControllerTransforms
    }

    if (Array.isArray(input)) {
      if (input.length > this._controllerCount) {
        throw new RangeError(`Expected controllerTransforms array length (${input.length}) to not exceed controllerCount (${this._controllerCount})`)
      }
      for (let i = 0; i < input.length; i++) {
        activeControllerTransforms[i] = validateTransform(input[i])
      }
      return activeControllerTransforms
    }

    if (typeof input !== 'object') {
      throw new TypeError('Expected controllerTransforms to be a plain object mapping controller indices to Transform instances.')
    }

    for (const [key, transform] of Object.entries(input)) {
      const index = Number(key)
      if (!Number.isInteger(index) || index < 0 || index >= this._controllerCount) {
        throw new RangeError(`Invalid controller index "${key}" in controllerTransforms; expected integer in [0..${this._controllerCount - 1}]`)
      }
      activeControllerTransforms[index] = validateTransform(transform)
    }

    return activeControllerTransforms
  }

  /**
   * Internal implementation for clearing all 8 digit registers on one or all controllers.
   *
   * @private
   * @param {number} [controller] - Optional zero-based controller index.
   * @returns {Promise<void>}
   */
  async _clear(controller) {
    this._validateController(controller)
    for (let i = 0; i < 8; i++) {
      await this._shiftOut(Registers[`Digit${i}`], 0x00, controller)
    }
  }

  /**
   * Internal implementation for toggling the MAX7219 DisplayTest register.
   *
   * @private
   * @param {boolean} enable - True to turn on display test mode, false for normal operation.
   * @param {number} [controller] - Optional zero-based controller index.
   * @returns {Promise<void>}
   * @throws {TypeError} If `enable` is not a boolean or `controller` is not an integer.
   */
  async _displayTest(enable, controller) {
    if (typeof enable !== 'boolean') {
      throw new TypeError(`DisplayTest enable flag must be a boolean, received ${typeof enable}`)
    }
    this._validateController(controller)
    await this._shiftOut(Registers.DisplayTest, enable ? ON : OFF, controller)
    // Display test enable/disable requires approximately 250us of settling time so sleep for 10ms to be safe
    await delay(10)
  }

  /**
   * Internal implementation for writing the MAX7219 Intensity register.
   *
   * @private
   * @param {number} brightness - Integer brightness level between 0 and 15 inclusive.
   * @param {number} [controller] - Optional zero-based controller index.
   * @returns {Promise<void>}
   * @throws {TypeError} If `brightness` or `controller` is not an integer.
   * @throws {RangeError} If `brightness` is outside `[0, 15]`.
   */
  async _setIntensity(brightness, controller) {
    this._validateController(controller)
    if (!Number.isInteger(brightness)) {
      throw new TypeError(`Brightness must be an integer, received ${typeof brightness}`)
    }
    if (brightness < 0 || brightness > 15) {
      throw new RangeError('Brightness must be between 0 and 15')
    }
    await this._shiftOut(Registers.Intensity, brightness, controller)
  }

  /**
   * Internal implementation for toggling the MAX7219 Shutdown register.
   *
   * @private
   * @param {boolean} enable - True to enter low-power shutdown mode (`0x00`), false for normal operation (`0x01`).
   * @param {number} [controller] - Optional zero-based controller index.
   * @returns {Promise<void>}
   * @throws {TypeError} If `enable` is not a boolean or `controller` is not an integer.
   */
  async _shutdown(enable, controller) {
    if (typeof enable !== 'boolean') {
      throw new TypeError(`Shutdown enable flag must be a boolean, received ${typeof enable}`)
    }
    this._validateController(controller)
    await this._shiftOut(Registers.Shutdown, enable ? OFF : ON, controller)
  }

  /**
   * Internal implementation for initializing MAX7219 registers to default operating state.
   *
   * @private
   * @param {number} [controller] - Optional zero-based controller index.
   * @returns {Promise<void>}
   */
  async _reset(controller) {
    this._validateController(controller)
    const DEFAULT_SCAN_LIMIT = 7
    const MATRIX_DECODE_MODE = 0
    await this._displayTest(false, controller)
    await this._shiftOut(Registers.Shutdown, OFF, controller)
    await this._shiftOut(Registers.DecodeMode, MATRIX_DECODE_MODE, controller)
    await this._shiftOut(Registers.ScanLimit, DEFAULT_SCAN_LIMIT, controller)
    await this._clear(controller)
    await this._setIntensity(3, controller)
    await this._shiftOut(Registers.Shutdown, ON, controller)
  }

  /**
   * Shifts a `[register, data]` command out over SPI to all controllers or a single targeted controller
   * (padding all other daisy-chained slots with `Registers.NoOp`).
   *
   * @private
   * @param {number} register - MAX7219 register address byte.
   * @param {number} data - 8-bit data value to write to the register.
   * @param {number} [controller] - Target logical controller index, or `undefined` to broadcast to all controllers.
   * @returns {Promise<void>}
   * @throws {TypeError} If `controller` is defined and is not an integer.
   * @throws {RangeError} If a specific `controller` index is out of range.
   */
  _shiftOut(register, data, controller) {
    const spi = this._spi
    const buffer = this._buffer

    return new Promise((resolve, reject) => {
      if (controller === undefined) {
        for (let i = 0; i < buffer.length; i += 2) {
          buffer[i] = register
          buffer[i + 1] = data
        }
      } else {
        this._validateController(controller)
        for (let i = 0; i < buffer.length; i += 2) {
          buffer[i] = Registers.NoOp
          buffer[i + 1] = 0x00
        }
        const offset = this._resolvePhysicalSlot(controller) * 2
        buffer[offset] = register
        buffer[offset + 1] = data
      }
      spi.write(buffer, err => {
        if (err) {
          reject(err)
        }
        resolve()
      })
    })
  }

  /**
   * Clamps a bitboard value to an unsigned 64-bit integer and writes its 8 bytes to `Digit0`..`Digit7`
   * on a single controller.
   *
   * @private
   * @param {number} controller - Zero-based logical controller index.
   * @param {bigint|string|Array} bigIntOrOther - 64-bit BigInt or any format supported by `detectAndParseBitboard`.
   * @param {{ lsbFirst?: boolean }} [options={}] - Byte ordering option.
   * @returns {Promise<void>}
   * @throws {TypeError} If `controller` is not an integer or `options` is invalid.
   * @throws {RangeError} If `controller` is out of bounds.
   */
  async _installMatrix(controller, bigIntOrOther, options = {}) {
    if (controller === undefined) {
      throw new TypeError('Controller index is required for _installMatrix().')
    }
    this._validateController(controller)
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(`Expected options to be an object, received ${options === null ? 'null' : typeof options}`)
    }
    const { lsbFirst = false } = options
    validateBoolean(lsbFirst, 'lsbFirst')

    const bigInt = Max7219.convertToBigInt(bigIntOrOther)
    const clamped = BigInt.asUintN(64, bigInt)

    for (let i = 0n; i < 8n; i++) {
      const byteIndex = lsbFirst ? i : 7n - i
      const shift = byteIndex * 8n
      const byte = Number((clamped >> shift) & 0xFFn)
      await this._shiftOut(Registers[`Digit${i}`], byte, controller)
    }
  }

  /**
   * Number of daisy-chained MAX7219 controllers configured at construction.
   *
   * @returns {number}
   */
  get controllerCount() { return this._controllerCount }

  /**
   * Whether logical-to-physical SPI controller addressing order is reversed when `controllerOrder` is not set.
   *
   * @returns {boolean}
   */
  get reverseControllerOrder() { return this._reverseControllerOrder }

  /**
   * Updates whether logical-to-physical SPI controller addressing order is reversed.
   *
   * @param {boolean} value
   */
  set reverseControllerOrder(value) { this._reverseControllerOrder = Boolean(value) }

  /**
   * Explicit mapping from logical controller index `c` to physical SPI chain slot `controllerOrder[c]`.
   * Returns a defensive copy when configured, or `null`.
   *
   * @returns {number[]|null}
   */
  get controllerOrder() { return this._controllerOrder ? this._controllerOrder.slice() : null }

  /**
   * Validates and updates the logical-to-physical SPI slot permutation array (or `null` to clear).
   *
   * @param {number[]|null|undefined} value
   */
  set controllerOrder(value) { this._controllerOrder = this._installControllerOrder(value) }

  /**
   * Global transform applied to every controller unless bypassed.
   *
   * @returns {Transform|null}
   */
  get transform() { return this._transform }

  /**
   * Validates and updates the global transform (or `null` to clear).
   *
   * @param {Transform|null|undefined} value
   */
  set transform(value) { this._transform = validateTransform(value) }

  /**
   * Per-controller transforms indexed by logical controller `[0..controllerCount-1]`.
   * Returns a defensive copy of the internal transform array.
   *
   * @returns {Array<Transform|null>}
   */
  get controllerTransforms() { return this._controllerTransforms.slice() }

  /**
   * Validates and updates the per-controller transforms from a sparse `{ [index]: Transform }` map,
   * an array of transforms, or `null`/`undefined` to clear all per-controller transforms.
   *
   * @param {Object.<number, Transform|null>|Array<Transform|null>|null|undefined} value
   */
  set controllerTransforms(value) { this._controllerTransforms = this._installControllerTransforms(value) }

  /**
   * Active font adapter used by `letter()`, `display()`, `buildTextBoards()`, and `scroll()`
   * when no per-call `font` override is passed.
   *
   * @returns {Max7219FontAdapter|OledFontAdapter}
   */
  get fontAdapter() { return this._fontAdapter }

  /**
   * Updates the active default font adapter instance used by `letter()`, `display()`, `buildTextBoards()`,
   * and `scroll()` when no per-call `font` override is passed.
   *
   * @param {Max7219FontAdapter|OledFontAdapter} value
   * @throws {TypeError} If `value` does not expose a `.getMatrix()` method.
   */
  set fontAdapter(value) {
    if (!value || typeof value.getMatrix !== 'function') {
      throw new TypeError('Expected fontAdapter to be a font adapter instance with a getMatrix() method. Use installFont() for font names or oled-font-pack objects.')
    }
    this._fontAdapter = value
  }

  /**
   * Validates and updates the default font adapter from a built-in font name, an `oled-font-pack` font object,
   * or a pre-built font adapter instance.
   *
   * @param {string|OledFont|Max7219FontAdapter|OledFontAdapter} value
   * @throws {TypeError} If `value` is falsy.
   */
  installFont(value) {
    if (!value) {
      throw new TypeError('Expected font to be a built-in font name, oled-font-pack object, or font adapter.')
    }
    this._fontAdapter = this._resolveFontAdapter(value)
  }

  /**
   * Clears all LEDs on a specific controller or across all controllers if no argument is passed.
   *
   * @param {number} [controller] - Optional zero-based controller index. Omit to clear all controllers.
   * @returns {Promise<void>}
   */
  clear() {
    // if more than 0 arguments, the first argument is controller
    return (arguments.length > 0) ? this._clear(arguments[0]) : this._clear()
  }

  /**
   * Enables or disables MAX7219 display test mode (all LEDs full brightness).
   * Accepts either `(enable)` for all controllers or `(controller, enable)` for a specific controller.
   *
   * @param {number|boolean} controllerOrEnable - Controller index (when 2 args) or boolean enable flag (when 1 arg).
   * @param {boolean} [enable] - Boolean enable flag when targeting a specific controller.
   * @returns {Promise<void>}
   */
  displayTest() {
    // if more than 1 argument, they are [controller, enable]
    return (arguments.length > 1) ? this._displayTest(arguments[1], arguments[0]) : this._displayTest(arguments[0])
  }

  /**
   * Sets LED brightness intensity (`0`–`15`).
   * Accepts either `(intensity)` for all controllers or `(controller, intensity)` for a specific controller.
   *
   * @param {number} controllerOrIntensity - Controller index (when 2 args) or intensity `0`–`15` (when 1 arg).
   * @param {number} [intensity] - Brightness level `0`–`15` when targeting a specific controller.
   * @returns {Promise<void>}
   */
  setIntensity() {
    // if more than 1 argument, they are [controller, intensity]
    return (arguments.length > 1) ? this._setIntensity(arguments[1], arguments[0]) : this._setIntensity(arguments[0])
  }

  /**
   * Enables or disables MAX7219 low-power shutdown mode (blanking LEDs while preserving register contents).
   * Accepts either `(enable)` for all controllers or `(controller, enable)` for a specific controller.
   *
   * @param {number|boolean} controllerOrEnable - Controller index (when 2 args) or boolean shutdown flag (when 1 arg).
   * @param {boolean} [enable] - Boolean shutdown flag when targeting a specific controller (`true` = shutdown, `false` = normal operation).
   * @returns {Promise<void>}
   */
  shutdown() {
    // if more than 1 argument, they are [controller, enable]
    return (arguments.length > 1) ? this._shutdown(arguments[1], arguments[0]) : this._shutdown(arguments[0])
  }

  /**
   * Resets a specific controller (or all controllers) to default scan limit, no-decode matrix mode,
   * cleared display, intensity 3, and active operation.
   *
   * @param {number} [controller] - Optional zero-based controller index. Omit to reset all controllers.
   * @returns {Promise<void>}
   */
  reset() {
    // if more than 0 arguments, the first argument is controller
    return (arguments.length > 0) ? this._reset(arguments[0]) : this._reset()
  }

  /**
   * Converts a text string into an array of 64-bit BigInt bitboards using the configured font adapter
   * (or optional per-call `font`), with optional per-glyph transform applied.
   *
   * @param {string} text - Text string to convert into bitboards.
   * @param {Object} [options={}] - Optional glyph transform and font override.
   * @param {Transform|null} [options.glyphTransform=null] - Optional transform applied to each character glyph.
   * @param {string|OledFont|Max7219FontAdapter|OledFontAdapter|null} [options.font=null] - Optional per-call font override.
   * @returns {bigint[]} Array of 64-bit BigInt bitboards.
   * @throws {TypeError} If `text` is not a string or `options` is invalid.
   */
  buildTextBoards(text, options = {}) {
    if (typeof text !== 'string') {
      throw new TypeError(`Expected text to be a string, received ${typeof text}`)
    }
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(`Expected options to be an object, received ${options === null ? 'null' : typeof options}`)
    }
    const { glyphTransform = null, font = null } = options
    const validatedGlyphTransform = validateTransform(glyphTransform)
    const adapter = this._resolveFontAdapter(font)
    const chars = text.split('')
    const boards = new Array(chars.length)

    for (let i = 0; i < chars.length; i++) {
      let bigInt = rowsToBigIntMSB(adapter.getMatrix(chars[i]))
      if (validatedGlyphTransform) {
        bigInt = validatedGlyphTransform.apply(bigInt)
      }
      boards[i] = bigInt
    }

    return boards
  }

  /**
   * Parses, transforms, and writes a 64-bit bitboard or matrix representation to a specific controller.
   *
   * @param {number} controller - Zero-based logical controller index.
   * @param {bigint|string|Array} bigIntOrOther - 64-bit BigInt, 16-digit hex string, 8-row byte/hex/binary array, or 8x8 matrix.
   * @param {RenderOptions} [options={}] - Transform pipeline overrides and byte ordering options.
   * @returns {Promise<void>}
   * @throws {TypeError} If `controller` is not a valid integer, `options` is invalid, or the input cannot be resolved to a 64-bit BigInt.
   * @throws {RangeError} If `controller` is out of bounds.
   */
  set(controller, bigIntOrOther, options = {}) {
    if (controller === undefined) {
      throw new TypeError('Controller index is required for set().')
    }
    this._validateController(controller)
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(`Expected options to be an object, received ${options === null ? 'null' : typeof options}`)
    }
    const {
      lsbFirst,
      transform,
      bypassControllerTransform,
      bypassTransform
    } = validateRenderOptions(options)

    let bigInt = Max7219.convertToBigInt(bigIntOrOther)

    if (transform) {
      bigInt = transform.apply(bigInt)
    }
    if (!bypassControllerTransform) {
      const controllerTransform = this._controllerTransforms[controller]
      if (controllerTransform) {
        bigInt = controllerTransform.apply(bigInt)
      }
    }
    if (!bypassTransform) {
      if (this._transform) {
        bigInt = this._transform.apply(bigInt)
      }
    }

    return this._installMatrix(controller, bigInt, { lsbFirst })
  }

  /**
   * Renders a single character on a specific controller using the configured font adapter (or optional per-call `font`).
   *
   * @param {number} controller - Zero-based logical controller index.
   * @param {string|number} letter - Character (or multi-character OLED ligature) to render.
   * @param {RenderOptions} [options={}] - Transform, font, and byte-order options.
   * @returns {Promise<void>}
   * @throws {TypeError} If `controller` is not an integer, `letter` is not a string or finite number, or `options` is invalid.
   * @throws {RangeError} If `controller` is out of bounds.
   */
  letter(controller, letter, options = {}) {
    if (controller === undefined) {
      throw new TypeError('Controller index is required for letter().')
    }
    this._validateController(controller)

    let normalizedLetter
    if (typeof letter === 'string') {
      normalizedLetter = letter
    } else if (typeof letter === 'number' && Number.isFinite(letter)) {
      normalizedLetter = String(letter)
    } else {
      throw new TypeError(`Expected letter to be a string or finite number, received ${typeof letter}`)
    }

    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(`Expected options to be an object, received ${options === null ? 'null' : typeof options}`)
    }
    const { font = null, ...setOptions } = options
    validateRenderOptions(setOptions)
    const adapter = this._resolveFontAdapter(font)
    const matrix = adapter.getMatrix(normalizedLetter)
    const bigInt = rowsToBigIntMSB(matrix)
    return this.set(controller, bigInt, setOptions)
  }

  /**
   * Displays a static substring across the available controllers, padding unused trailing controllers with spaces.
   * Supports both modern `display(text, options)` and legacy positional `display(text, start = 0, length = -1, options = {})`.
   *
   * @param {string} text - Source text to display.
   * @param {number|DisplayOptions} [startOrOptions=0] - Starting character index within `text` (number) or options object.
   * @param {number|RenderOptions} [lengthOrOptions=-1] - Maximum characters to display (`-1` for no limit) or rendering options object.
   * @param {RenderOptions} [maybeOptions={}] - Rendering options when positional `start` and `length` are passed.
   * @returns {Promise<void>}
   * @throws {TypeError} If `text` is not a string, `start`/`length` are not integers, or `options` is invalid.
   * @throws {RangeError} If `start < 0` or `length < -1`.
   */
  async display(text, startOrOptions = 0, lengthOrOptions = -1, maybeOptions = {}) {
    if (typeof text !== 'string') {
      throw new TypeError(`Expected text to be a string, received ${typeof text}`)
    }

    let resolvedOptions
    if (typeof startOrOptions === 'object' && startOrOptions !== null && !Array.isArray(startOrOptions)) {
      resolvedOptions = startOrOptions
    } else if (typeof lengthOrOptions === 'object' && lengthOrOptions !== null && !Array.isArray(lengthOrOptions)) {
      resolvedOptions = { ...lengthOrOptions, start: startOrOptions }
    } else {
      if (maybeOptions === null || typeof maybeOptions !== 'object' || Array.isArray(maybeOptions)) {
        throw new TypeError(`Expected options to be an object, received ${maybeOptions === null ? 'null' : typeof maybeOptions}`)
      }
      resolvedOptions = { ...maybeOptions, start: startOrOptions, length: lengthOrOptions }
    }

    const { start = 0, length = -1, ...letterOptions } = resolvedOptions

    if (!Number.isInteger(start)) {
      throw new TypeError(`Expected start to be an integer, received ${typeof start}`)
    }
    if (start < 0) {
      throw new RangeError(`Expected start to be a non-negative integer, received ${start}`)
    }
    if (!Number.isInteger(length)) {
      throw new TypeError(`Expected length to be an integer, received ${typeof length}`)
    }
    if (length < -1) {
      throw new RangeError(`Expected length to be >= -1, received ${length}`)
    }

    validateRenderOptions(letterOptions)
    this._resolveFontAdapter(letterOptions.font)

    const controllerCount = this._controllerCount
    let displayText = text
    if (start > 0) {
      displayText = displayText.substring(start)
    }

    const displayTextLength = Math.min(controllerCount, (length >= 0 && length <= displayText.length) ? length : displayText.length)
    displayText = displayText.substring(0, Math.min(controllerCount, displayTextLength)).padEnd(controllerCount, ' ')
    for (let controller = 0; controller < this._controllerCount; controller++) {
      await this.letter(controller, displayText.charAt(controller), letterOptions)
    }
  }

  /**
   * Pre-resolves the immutable transform pipeline for each logical controller.
   *
   * @private
   * @param {Transform|null} transform - Local call-level transform.
   * @param {boolean} bypassControllerTransform - Whether to skip `this._controllerTransforms`.
   * @param {boolean} bypassTransform - Whether to skip `this._transform`.
   * @returns {Array<Transform[]>} Array of ordered transform lists indexed by controller.
   */
  _buildControllerPipelines(transform, bypassControllerTransform, bypassTransform) {
    const controllerCount = this._controllerCount
    const controllerPipelines = new Array(controllerCount)

    for (let c = 0; c < controllerCount; c++) {
      const steps = []
      if (transform) steps.push(transform)
      if (!bypassControllerTransform && this._controllerTransforms[c]) {
        steps.push(this._controllerTransforms[c])
      }
      if (!bypassTransform && this._transform) {
        steps.push(this._transform)
      }
      controllerPipelines[c] = steps
    }

    return controllerPipelines
  }

  /**
   * Writes an entire multi-controller frame (one 64-bit bitboard per logical controller)
   * in 8 batched SPI transfers (one transfer per Digit0..Digit7 row across all controllers),
   * mapping each logical controller to its physical SPI slot via `controllerOrder` or `reverseControllerOrder`.
   *
   * @private
   * @param {BigUint64Array|bigint[]} boards - 64-bit bitboard values indexed by logical controller.
   * @param {boolean} lsbFirst - Whether to map byte 0 (LSB) to Digit0 instead of MSB-first.
   * @returns {Promise<void>}
   */
  async _writeFrame(boards, lsbFirst) {
    const spi = this._spi
    const buffer = this._buffer
    const count = this._controllerCount

    for (let d = 0; d < 8; d++) {
      await new Promise((resolve, reject) => {
        const register = Registers[`Digit${d}`]
        const byteIndex = lsbFirst ? BigInt(d) : BigInt(7 - d)
        const shift = byteIndex * 8n

        for (let c = 0; c < count; c++) {
          const offset = this._resolvePhysicalSlot(c) * 2
          buffer[offset] = register
          buffer[offset + 1] = Number((boards[c] >> shift) & 0xFFn)
        }

        spi.write(buffer, err => (err ? reject(err) : resolve()))
      })
    }
  }

  /**
   * Scrolls a text string or array of bitboards/sprites horizontally across all daisy-chained controllers
   * using batched SPI frame writes and automatic pass-0 frame memoization when `loop` is `true` or `> 1`.
   *
   * @param {string|Array<bigint|string|Array>} textOrBoards - Text message or array of 64-bit bitboards/matrices to scroll.
   * @param {ScrollOptions} [options={}] - Scroll speed, direction, padding, loop, font, and transform options.
   * @returns {Promise<void>} Resolves when a non-infinite scroll finishes.
   * @throws {RangeError} If `options.direction` is not `'left'` or `'right'`, `options.speed < 0`, or `options.loop` is not a boolean or positive integer.
   * @throws {TypeError} If `textOrBoards` is not a string or array, or any option has an invalid type.
   */
  async scroll(textOrBoards, options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(`Expected options to be an object, received ${options === null ? 'null' : typeof options}`)
    }

    const conf = {
      ...DEFAULT_SCROLL_OPTIONS,
      ...options
    }
    const {
      speed,
      scrollIn,
      scrollOut,
      scrollIncrement,
      direction,
      glyphTransform = null,
      font = null
    } = conf

    if (typeof speed !== 'number' || !Number.isFinite(speed)) {
      throw new TypeError(`Invalid speed option "${speed}". Expected finite number, received ${typeof speed}.`)
    }
    if (speed < 0) {
      throw new RangeError(`Invalid speed option ${speed}. Expected non-negative number.`)
    }

    validateBoolean(scrollIn, 'scrollIn')
    validateBoolean(scrollOut, 'scrollOut')

    if (typeof scrollIncrement !== 'number' || !Number.isFinite(scrollIncrement)) {
      throw new TypeError(`Invalid scrollIncrement option "${scrollIncrement}". Expected finite number, received ${typeof scrollIncrement}.`)
    }

    const {
      lsbFirst,
      transform: validatedTransform,
      bypassControllerTransform,
      bypassTransform
    } = validateRenderOptions(conf)

    const validatedGlyphTransform = validateTransform(glyphTransform)

    if (direction !== 'left' && direction !== 'right') {
      throw new RangeError(`Invalid scroll direction "${direction}". Expected "left" or "right".`)
    }

    let maxPasses
    if (typeof conf.loop === 'boolean') {
      maxPasses = conf.loop ? Infinity : 1
    } else if (Number.isInteger(conf.loop) && conf.loop >= 1) {
      maxPasses = conf.loop
    } else {
      throw new RangeError(`Invalid loop option "${conf.loop}". Expected boolean or positive integer.`)
    }

    const matrixSize = 8
    const controllerCount = this._controllerCount
    const totalPixels = controllerCount * matrixSize

    let adjustedScrollIncrement = scrollIncrement <= 0 ? 1 : scrollIncrement
    adjustedScrollIncrement = Math.min(totalPixels, adjustedScrollIncrement)

    const fontAdapter = this._resolveFontAdapter(font)
    const { stream, textByteLen } = buildScrollStream(textOrBoards, totalPixels, validatedGlyphTransform, fontAdapter)
    const controllerPipelines = this._buildControllerPipelines(
      validatedTransform,
      bypassControllerTransform,
      bypassTransform
    )

    let startPos, endPos, step
    if (direction === 'left') {
      startPos = scrollIn ? 0 : totalPixels
      endPos = scrollOut
        ? totalPixels + textByteLen
        : Math.max(startPos, textByteLen)
      step = adjustedScrollIncrement
    } else {
      startPos = scrollIn
        ? totalPixels + textByteLen
        : Math.max(totalPixels, textByteLen)
      endPos = scrollOut
        ? 0
        : Math.min(startPos, totalPixels)
      step = -adjustedScrollIncrement
    }

    const buildFrameAt = (pos) => {
      const frameBoards = new BigUint64Array(controllerCount)
      for (let controller = 0; controller < controllerCount; controller++) {
        const base = pos + (controller * matrixSize)
        let bigInt =
          (BigInt(stream[base]) << 56n) |
          (BigInt(stream[base + 1]) << 48n) |
          (BigInt(stream[base + 2]) << 40n) |
          (BigInt(stream[base + 3]) << 32n) |
          (BigInt(stream[base + 4]) << 24n) |
          (BigInt(stream[base + 5]) << 16n) |
          (BigInt(stream[base + 6]) << 8n) |
          BigInt(stream[base + 7])

        const pipeline = controllerPipelines[controller]
        for (let p = 0, l = pipeline.length; p < l; p++) {
          bigInt = pipeline[p].apply(bigInt)
        }
        frameBoards[controller] = bigInt
      }
      return frameBoards
    }

    const frames = []
    let pass = 0

    do {
      if (pass === 0) {
        let lastPos = null
        for (
          let pos = startPos;
          step > 0 ? pos <= endPos : pos >= endPos;
          pos += step
        ) {
          lastPos = pos
          const frameBoards = buildFrameAt(pos)
          if (maxPasses > 1) {
            frames.push(frameBoards)
          }
          await this._writeFrame(frameBoards, lsbFirst)
          await delay(speed)
        }

        if (lastPos !== endPos) {
          const finalBoards = buildFrameAt(endPos)
          if (maxPasses > 1) {
            frames.push(finalBoards)
          }
          await this._writeFrame(finalBoards, lsbFirst)
          await delay(speed)
        }
      } else {
        for (let f = 0, l = frames.length; f < l; f++) {
          await this._writeFrame(frames[f], lsbFirst)
          await delay(speed)
        }
      }
      pass++
    } while (pass < maxPasses)
  }

  /**
   * Returns a blank 8-byte zero-filled matrix array.
   *
   * @returns {number[]} `[0, 0, 0, 0, 0, 0, 0, 0]`.
   */
  static emptyMatrix() {
    return [0, 0, 0, 0, 0, 0, 0, 0]
  }

  /**
   * Returns a blank 64-bit unsigned zero bitboard.
   *
   * @returns {bigint} `0x0000000000000000n`.
   */
  static emptyMatrixBigInt() {
    return 0x0000000000000000n
  }

  /**
   * Converts a 64-bit BigInt or any supported serialized matrix format into a BigInt bitboard.
   *
   * @param {bigint|string|Array} bigIntOrOther - Input bitboard representation.
   * @returns {bigint} Parsed 64-bit BigInt bitboard.
   * @throws {TypeError} If the input cannot be converted to a BigInt.
   */
  static convertToBigInt(bigIntOrOther) {
    let bigInt = bigIntOrOther
    if (typeof bigInt !== 'bigint') {
      const detected = detectAndParseBitboard(bigIntOrOther)
      bigInt = detected.board
    }
    if (typeof bigInt !== 'bigint') {
      throw new TypeError('Matrix must be represented as a BigInt.')
    }
    return bigInt
  }

  /**
   * Instantiates the appropriate font adapter (`Max7219FontAdapter` for built-in font names,
   * or `OledFontAdapter` for `oled-font-pack` font objects), or returns an existing adapter unchanged.
   *
   * @param {string|OledFont|Max7219FontAdapter|OledFontAdapter} fontNameOrFont - Built-in font name, OLED font object, or font adapter.
   * @returns {Max7219FontAdapter|OledFontAdapter} Configured font adapter instance.
   */
  static createFontAdapter(fontNameOrFont) { return createFontAdapter(fontNameOrFont) }
}

module.exports = Max7219