'use strict'

const { describe, it, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const Module = require('node:module')

const spiWrites = []

const mockSpi = {
  initialize() {
    return {
      write(buffer, cb) {
        spiWrites.push(Buffer.from(buffer))
        if (cb) cb(null)
      }
    }
  }
}

const origLoad = Module._load
Module._load = function (request, parent, isMain) {
  if (request === 'pi-spi') return mockSpi
  return origLoad.apply(this, arguments)
}

const rootPkg = require('../index')
const libPkg = require('../lib/index')

describe('root index.js', () => {
  beforeEach(() => {
    spiWrites.length = 0
  })

  it('re-exports the exact lib/index.js module object', () => {
    assert.strictEqual(rootPkg, libPkg)
  })

  it('supports end-to-end usage from the top-level package entry point', async () => {
    const adapter = rootPkg.createFontAdapter('sinclair')
    assert.ok(adapter instanceof rootPkg.Max7219FontAdapter)

    const matrix = new rootPkg.Max7219({
      controllerCount: 2,
      transform: rootPkg.Transforms.counterClockwise90
    })

    await matrix.letter(0, 'A')
    assert.equal(spiWrites.length, 8)
    assert.equal(spiWrites[0].length, 4)
  })
})
