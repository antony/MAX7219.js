'use strict'
const Max7219 = require('..')
const controllerCount = 4

const m = new Max7219({ device: '/dev/spidev0.0', rotate: 0, controllerCount})

const matrix = [
  [0,0,0,0,0,0,0,0],
  [0,1,0,0,0,0,1,0],
  [0,1,0,1,0,0,1,0],
  [0,1,0,0,0,0,1,0],
  [0,1,0,1,1,0,1,0],
  [0,0,0,0,0,0,0,0],
  [0,1,0,1,0,0,1,0],
  [0,0,0,0,0,0,0,0]
  ]

async function init () {
  await m.reset()
  await m.set(0, matrix)
}

init()