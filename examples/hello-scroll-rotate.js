'use strict'
const { Max7219, Transforms } = require('..')
const controllerCount = 4

const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount,
  transform: Transforms.counterClockwise90
})

async function init() {
  await m.reset()
  await m.scroll('HELLO WORLD', {
    scrollIn: true,
    loop: false,
    speed: 100,
    glyphTransform: Transforms.rotate270
  })
  await m.reset()
}

init()
