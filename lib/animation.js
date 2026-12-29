'use strict'
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Binds a `Max7219` driver instance, target `controllerId`, an immutable sequence of boards,
 * and render options while tracking its own playback cursor so the same board array can be
 * shared across multiple controllers with independent phase offsets or transforms.
 */
class Renderer {
  /**
   * @param {Object} max7219 - The MAX7219 driver instance (must expose a .set() method).
   * @param {number} controllerId - Non-negative integer target matrix index.
   * @param {Array} boards - Non-empty array of 8x8 boards/bitboards to render.
   * @param {Object} [options={}] - Optional rendering configuration passed to `max7219.set()`.
   * @param {number} [options.startIndex=0] - Optional starting board offset within `boards`.
   * @param {Object|null} [options.transform=null] - Optional Transform passed to `max7219.set()`.
   */
  constructor(max7219, controllerId, boards, options = {}) {
    if (!max7219 || typeof max7219.set !== 'function') {
      throw new TypeError('max7219 must be an object with a set() method.')
    }

    if (!Number.isInteger(controllerId) || controllerId < 0) {
      throw new RangeError('controllerId must be a non-negative integer.')
    }

    if (!Array.isArray(boards) || boards.length === 0) {
      throw new TypeError('boards must be a non-empty array.')
    }

    if (boards.some(board => board === undefined || board === null)) {
      throw new TypeError('boards must not contain null or undefined entries.')
    }

    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('options must be a plain object.')
    }

    const { startIndex = 0, transform = null, ...renderOptions } = options

    if (!Number.isInteger(startIndex) || startIndex < 0 || startIndex >= boards.length) {
      throw new RangeError(`startIndex must be an integer in [0..${boards.length - 1}].`)
    }

    if (transform !== null && (typeof transform !== 'object' || Array.isArray(transform))) {
      throw new TypeError('transform must be an object or null.')
    }

    this._max7219 = max7219
    this._controllerId = controllerId
    this._boards = Object.freeze([...boards])
    this._startIndex = startIndex
    this._options = { ...renderOptions, transform }

    this._cursor = this._startIndex
    this._remaining = this._boards.length
  }

  /**
   * Bound MAX7219 driver instance.
   *
   * @returns {Object}
   */
  get max7219() {
    return this._max7219
  }

  /**
   * Zero-based target controller index.
   *
   * @returns {number}
   */
  get controllerId() {
    return this._controllerId
  }

  /**
   * Frozen array of boards managed by this renderer.
   *
   * @returns {readonly Array<*>}
   */
  get boards() {
    return this._boards
  }

  /**
   * Starting index offset within `boards`.
   *
   * @returns {number}
   */
  get startIndex() {
    return this._startIndex
  }

  /**
   * Defensive copy of rendering options passed to `max7219.set()`.
   *
   * @returns {Object}
   */
  get options() {
    return { ...this._options }
  }

  /**
   * Current zero-based playback cursor index within `boards`.
   *
   * @returns {number}
   */
  get cursor() {
    return this._cursor
  }

  /**
   * Number of boards remaining in the current pass.
   *
   * @returns {number}
   */
  get remaining() {
    return this._remaining
  }

  /**
   * Resets playback cursor and remaining board count back to `startIndex`.
   */
  reset() {
    this._cursor = this._startIndex
    this._remaining = this._boards.length
  }

  /**
   * Renders the current board to the target controller and advances the cursor.
   *
   * @param {boolean} [cycle=true] - Wraps around continuously when true; stops after one pass when false.
   * @returns {Promise<boolean>} Resolves to `true` if a board was rendered, or `false` if exhausted.
   */
  async step(cycle = true) {
    if (this._remaining === 0) {
      return false
    }

    const board = this._boards[this._cursor]
    this._cursor = (this._cursor + 1) % this._boards.length

    if (!cycle) {
      this._remaining -= 1
    }

    await this._max7219.set(this._controllerId, board, this._options)
    return true
  }
}

/**
 * Synchronized animation clock that steps one or more `Renderer` instances in lockstep.
 */
class Animator {
  /**
   * @param {Renderer|Renderer[]} renderers - A single Renderer or non-empty array of Renderer instances.
   * @param {Object} [options={}] - Optional timing configuration.
   * @param {number} [options.duration=500] - Positive finite frame duration in milliseconds.
   */
  constructor(renderers, options = {}) {
    const rendererList = Array.isArray(renderers) ? renderers : [renderers]

    if (rendererList.length === 0 || rendererList.some(r => !(r instanceof Renderer))) {
      throw new TypeError('renderers must be a Renderer or a non-empty array of Renderer instances.')
    }

    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('options must be a plain object.')
    }

    const { duration = 500 } = options

    this._renderers = [...rendererList]
    this._duration = this._validateDuration(duration)
    this._timer = null
    this._isPlaying = false
    this._resolveOnce = null
  }

  /**
   * Validates that `duration` is a positive finite number.
   *
   * @private
   * @param {number} duration
   * @returns {number}
   * @throws {RangeError} If `duration` is not a positive finite number.
   */
  _validateDuration(duration) {
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
      throw new RangeError('duration must be a positive finite number.')
    }
    return duration
  }

  /**
   * Defensive copy of attached `Renderer` instances.
   *
   * @returns {Renderer[]}
   */
  get renderers() {
    return this._renderers.slice()
  }

  /**
   * Frame duration in milliseconds between synchronized ticks.
   *
   * @returns {number}
   */
  get duration() {
    return this._duration
  }

  /**
   * Updates the frame duration in milliseconds for subsequent ticks.
   *
   * @param {number} value
   */
  set duration(value) {
    this._duration = this._validateDuration(value)
  }

  /**
   * Whether the animator is currently running (`start()`, `resume()`, or `playOnce()`).
   *
   * @returns {boolean}
   */
  get isPlaying() {
    return this._isPlaying
  }

  /**
   * Adds another `Renderer` to the synchronized clock.
   *
   * @param {Renderer} renderer - Renderer instance to add.
   * @returns {this}
   */
  addRenderer(renderer) {
    if (!(renderer instanceof Renderer)) {
      throw new TypeError('renderer must be an instance of Renderer.')
    }
    this._renderers.push(renderer)
    return this
  }

  /**
   * Removes a `Renderer` from the synchronized clock.
   *
   * @param {Renderer} renderer - Renderer instance to remove.
   * @returns {boolean} True if the renderer was found and removed.
   */
  removeRenderer(renderer) {
    const index = this._renderers.indexOf(renderer)
    if (index === -1) return false
    this._renderers.splice(index, 1)
    return true
  }

  /**
   * Steps all attached renderers sequentially so SPI bus writes stay ordered.
   *
   * @private
   * @param {boolean} [cycle=true] - Whether renderers wrap around continuously.
   * @returns {Promise<void>}
   */
  async _stepAll(cycle = true) {
    for (const renderer of this._renderers) {
      await renderer.step(cycle)
    }
  }

  /**
   * Starts or continues the looping playback schedule from current cursor positions.
   *
   * @private
   */
  _scheduleLoop() {
    this._isPlaying = true

    const tick = async () => {
      await this._stepAll(true)
      if (this._isPlaying) {
        this._timer = setTimeout(tick, this._duration)
      }
    }

    tick()
  }

  /**
   * Resets all renderers and starts looping all controllers in lockstep.
   */
  start() {
    this.stop()
    for (const renderer of this._renderers) {
      renderer.reset()
    }
    this._scheduleLoop()
  }

  /**
   * Pauses playback on current frames without resetting renderer cursors.
   */
  pause() {
    this._isPlaying = false
    if (this._timer) {
      clearTimeout(this._timer)
      this._timer = null
    }
  }

  /**
   * Resumes a paused looping animation from each renderer's current cursor.
   */
  resume() {
    if (this._isPlaying) return
    this._scheduleLoop()
  }

  /**
   * Plays through all renderers once in lockstep and resolves when the longest sequence finishes.
   * Calling `stop()` early cancels the timer and resolves the returned Promise.
   *
   * @returns {Promise<void>}
   */
  playOnce() {
    this.stop()
    for (const renderer of this._renderers) {
      renderer.reset()
    }
    this._isPlaying = true

    return new Promise((resolve, reject) => {
      this._resolveOnce = resolve

      const tick = async () => {
        try {
          await this._stepAll(false)

          const anyRemaining = this._renderers.some(r => r.remaining > 0)
          if (!this._isPlaying || !anyRemaining) {
            this.stop()
          } else {
            this._timer = setTimeout(tick, this._duration)
          }
        } catch (err) {
          this._resolveOnce = null
          this.stop()
          reject(err)
        }
      }

      tick()
    })
  }

  /**
   * Stops playback, clears any pending timer, and resolves any pending `playOnce()` Promise.
   */
  stop() {
    this._isPlaying = false
    if (this._timer) {
      clearTimeout(this._timer)
      this._timer = null
    }
    if (this._resolveOnce) {
      const resolve = this._resolveOnce
      this._resolveOnce = null
      resolve()
    }
  }
}

module.exports = { Renderer, Animator }
