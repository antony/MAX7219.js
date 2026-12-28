'use strict'
const { Max7219, Transforms, TransformBuilder } = require('..')
const controllerCount = 4

const glyphTransform = new TransformBuilder()
  .rotate(90)
  .build()

const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount,
  reverseControllerOrder: false,
  transform: Transforms.counterClockwise90
})

async function init() {
  await m.reset()
  await m.scroll('HELLO WORLD', {
    scrollIn: true,
    loop: false,
    speed: 100,
    glyphTransform
  })
  await m.reset()
}

init()
