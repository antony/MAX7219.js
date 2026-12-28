'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const Module = require('node:module')

const origLoad = Module._load
Module._load = function (request) {
  if (request === 'pi-spi') {
    return {}
  }
  return origLoad.apply(this, arguments)
}

let lib
try {
  lib = require('../../lib')
} finally {
  Module._load = origLoad
}

describe('lib/index.js exports', () => {
  it('exports Renderer, Animator, Max7219, transforms, font adapters, Bitboard8x8, Registers, and getFont', () => {
    assert.equal(typeof lib.Renderer, 'function')
    assert.equal(typeof lib.Animator, 'function')
    assert.equal(typeof lib.Max7219, 'function')
    assert.equal(typeof lib.Transform, 'function')
    assert.equal(typeof lib.TransformBuilder, 'function')
    assert.equal(typeof lib.Transforms, 'object')
    assert.equal(typeof lib.normalizeRotate, 'function')
    assert.equal(typeof lib.Max7219FontAdapter, 'function')
    assert.equal(typeof lib.OledFontAdapter, 'function')
    assert.equal(typeof lib.createFontAdapter, 'function')
    assert.equal(typeof lib.Bitboard8x8, 'object')
    assert.equal(typeof lib.Registers, 'object')
    assert.equal(typeof lib.getFont, 'function')
  })

  it('re-exports working normalizeRotate helper', () => {
    assert.equal(lib.normalizeRotate(-90), 270)
    assert.equal(lib.normalizeRotate(450), 90)
  })
})
