'use strict'

const { describe, it, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { Renderer, Animator } = require('../../lib/animation')
const { Transforms } = require('../../lib/transform')

function createMockDriver(onSet) {
  const calls = []
  return {
    calls,
    async set(controllerId, board, options) {
      calls.push({ controllerId, board, options })
      if (onSet) return onSet(controllerId, board, options)
    }
  }
}

describe('Renderer', () => {
  describe('constructor & getters', () => {
    it('validates max7219, controllerId, boards, options, startIndex, and transform', () => {
      const driver = createMockDriver()

      // Invalid max7219
      assert.throws(() => new Renderer(null, 0, [1n]), TypeError)
      assert.throws(() => new Renderer({}, 0, [1n]), TypeError)

      // Invalid controllerId
      assert.throws(() => new Renderer(driver, -1, [1n]), RangeError)
      assert.throws(() => new Renderer(driver, 1.5, [1n]), RangeError)
      assert.throws(() => new Renderer(driver, '0', [1n]), RangeError)

      // Invalid boards
      assert.throws(() => new Renderer(driver, 0, 'not-array'), TypeError)
      assert.throws(() => new Renderer(driver, 0, []), TypeError)
      assert.throws(() => new Renderer(driver, 0, [1n, null]), TypeError)
      assert.throws(() => new Renderer(driver, 0, [1n, undefined]), TypeError)

      // Invalid options
      assert.throws(() => new Renderer(driver, 0, [1n], null), TypeError)
      assert.throws(() => new Renderer(driver, 0, [1n], []), TypeError)
      assert.throws(() => new Renderer(driver, 0, [1n], 'bad'), TypeError)

      // Invalid startIndex
      assert.throws(() => new Renderer(driver, 0, [1n, 2n], { startIndex: -1 }), RangeError)
      assert.throws(() => new Renderer(driver, 0, [1n, 2n], { startIndex: 2 }), RangeError)
      assert.throws(() => new Renderer(driver, 0, [1n, 2n], { startIndex: 0.5 }), RangeError)
      assert.throws(() => new Renderer(driver, 0, [1n, 2n], { startIndex: '0' }), RangeError)

      // Invalid transform
      assert.throws(() => new Renderer(driver, 0, [1n], { transform: 'bad' }), TypeError)
      assert.throws(() => new Renderer(driver, 0, [1n], { transform: [] }), TypeError)
    })

    it('initializes private backing fields, getters, frozen boards, and defensive options copy', () => {
      const driver = createMockDriver()
      const rawBoards = [0x01n, 0x02n, 0x04n]
      const renderer = new Renderer(driver, 2, rawBoards, {
        startIndex: 1,
        transform: Transforms.rotate90,
        lsbFirst: true
      })

      assert.strictEqual(renderer.max7219, driver)
      assert.equal(renderer.controllerId, 2)
      assert.deepEqual(renderer.boards, [0x01n, 0x02n, 0x04n])
      assert.ok(Object.isFrozen(renderer.boards))
      assert.equal(renderer.startIndex, 1)
      assert.equal(renderer.cursor, 1)
      assert.equal(renderer.remaining, 3)

      // External mutation of input array does not affect frozen boards
      rawBoards.push(0x08n)
      assert.equal(renderer.boards.length, 3)

      // options getter returns a defensive copy
      const opts = renderer.options
      assert.deepEqual(opts, { lsbFirst: true, transform: Transforms.rotate90 })
      opts.lsbFirst = false
      assert.equal(renderer.options.lsbFirst, true)
    })
  })

  describe('step() & reset()', () => {
    it('steps continuously when cycle=true and stops after one pass when cycle=false', async () => {
      const driver = createMockDriver()
      const renderer = new Renderer(driver, 0, [10n, 20n], { startIndex: 1 })

      // Default cycle = true wraps around indefinitely
      assert.equal(await renderer.step(), true)
      assert.equal(await renderer.step(true), true)
      assert.equal(await renderer.step(true), true)
      assert.deepEqual(driver.calls.map(c => c.board), [20n, 10n, 20n])
      assert.equal(renderer.remaining, 2)

      // reset() restores cursor to startIndex and remaining to boards.length
      renderer.reset()
      assert.equal(renderer.cursor, 1)
      assert.equal(renderer.remaining, 2)

      // cycle = false consumes boards once and returns false when exhausted
      driver.calls.length = 0
      assert.equal(await renderer.step(false), true)
      assert.equal(renderer.remaining, 1)
      assert.equal(await renderer.step(false), true)
      assert.equal(renderer.remaining, 0)
      assert.equal(await renderer.step(false), false)
      assert.deepEqual(driver.calls.map(c => c.board), [20n, 10n])
    })
  })
})

describe('Animator', () => {
  let activeAnimators = []

  afterEach(() => {
    for (const anim of activeAnimators) {
      anim.stop()
    }
    activeAnimators = []
  })

  describe('constructor, getters/setters, addRenderer & removeRenderer', () => {
    it('validates renderers, options, duration, addRenderer, and removeRenderer', () => {
      const driver = createMockDriver()
      const r0 = new Renderer(driver, 0, [1n, 2n])
      const r1 = new Renderer(driver, 1, [3n, 4n])

      // Invalid renderers
      assert.throws(() => new Animator([]), TypeError)
      assert.throws(() => new Animator(null), TypeError)
      assert.throws(() => new Animator([r0, 'bad']), TypeError)

      // Invalid options
      assert.throws(() => new Animator(r0, null), TypeError)
      assert.throws(() => new Animator(r0, []), TypeError)
      assert.throws(() => new Animator(r0, 'bad'), TypeError)

      // Invalid duration in constructor and setter
      assert.throws(() => new Animator(r0, { duration: 0 }), RangeError)
      assert.throws(() => new Animator(r0, { duration: -10 }), RangeError)
      assert.throws(() => new Animator(r0, { duration: Infinity }), RangeError)
      assert.throws(() => new Animator(r0, { duration: '100' }), RangeError)

      const anim = new Animator(r0)
      assert.equal(anim.duration, 500)
      assert.equal(anim.isPlaying, false)
      assert.deepEqual(anim.renderers, [r0])

      // Defensive copy on renderers getter
      const copy = anim.renderers
      copy.push(r1)
      assert.equal(anim.renderers.length, 1)

      // Valid and invalid duration updates
      anim.duration = 120
      assert.equal(anim.duration, 120)
      assert.throws(() => { anim.duration = 0 }, RangeError)

      // addRenderer & removeRenderer
      assert.throws(() => anim.addRenderer('bad'), TypeError)
      assert.strictEqual(anim.addRenderer(r1), anim)
      assert.deepEqual(anim.renderers, [r0, r1])
      assert.equal(anim.removeRenderer(r0), true)
      assert.equal(anim.removeRenderer(r0), false)
      assert.deepEqual(anim.renderers, [r1])
    })
  })

  describe('synchronized playback: start(), pause(), resume(), playOnce(), stop()', () => {
    it('steps multiple controllers in lockstep across start(), pause(), resume(), and stop()', async () => {
      const driver = createMockDriver()
      const sharedBoards = [1n, 2n, 3n]
      const r0 = new Renderer(driver, 0, sharedBoards, { startIndex: 0 })
      const r1 = new Renderer(driver, 1, sharedBoards, { startIndex: 1 })

      const anim = new Animator([r0, r1], { duration: 15 })
      activeAnimators.push(anim)

      anim.start()
      assert.equal(anim.isPlaying, true)

      // Let at least 2 ticks run
      await new Promise(resolve => setTimeout(resolve, 25))
      anim.pause()
      assert.equal(anim.isPlaying, false)

      // Calling pause() again when already paused is a safe no-op
      anim.pause()

      const pausedCount = driver.calls.length
      assert.ok(pausedCount >= 4)
      // Tick 0 rendered controller 0 -> 1n, controller 1 -> 2n in lockstep
      assert.deepEqual(driver.calls[0], { controllerId: 0, board: 1n, options: { transform: null } })
      assert.deepEqual(driver.calls[1], { controllerId: 1, board: 2n, options: { transform: null } })

      // Calling resume() while already playing is a safe no-op
      anim.resume()
      assert.equal(anim.isPlaying, true)
      anim.resume()

      await new Promise(resolve => setTimeout(resolve, 25))
      assert.ok(driver.calls.length > pausedCount)

      anim.stop()
      assert.equal(anim.isPlaying, false)
    })

    it('plays through uneven renderers once in playOnce() and resolves when longest finishes', async () => {
      const driver = createMockDriver()
      const shortRenderer = new Renderer(driver, 0, [10n])
      const longRenderer = new Renderer(driver, 1, [20n, 30n, 40n])

      const anim = new Animator([shortRenderer, longRenderer], { duration: 10 })
      activeAnimators.push(anim)

      await anim.playOnce()
      assert.equal(anim.isPlaying, false)
      assert.deepEqual(
        driver.calls.map(c => [c.controllerId, c.board]),
        [
          [0, 10n],
          [1, 20n],
          [1, 30n],
          [1, 40n]
        ]
      )
    })

    it('resolves playOnce() early when stop() is called mid-playback', async () => {
      const driver = createMockDriver()
      const r0 = new Renderer(driver, 0, [1n, 2n, 3n, 4n])
      const anim = new Animator(r0, { duration: 40 })
      activeAnimators.push(anim)

      const promise = anim.playOnce()
      setTimeout(() => anim.stop(), 10)
      await promise
      assert.equal(anim.isPlaying, false)
      assert.ok(driver.calls.length < 4)
    })

    it('rejects playOnce() and cleans up state when a renderer throws an error', async () => {
      const driver = createMockDriver(async () => {
        throw new Error('SPI failure during animation')
      })
      const r0 = new Renderer(driver, 0, [1n, 2n])
      const anim = new Animator(r0, { duration: 10 })
      activeAnimators.push(anim)

      await assert.rejects(() => anim.playOnce(), /SPI failure during animation/)
      assert.equal(anim.isPlaying, false)
    })
  })
})
