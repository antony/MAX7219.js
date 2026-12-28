'use strict'
const { Max7219, TransformBuilder } = require('..')
const controllerCount = 4

// Legacy `flip: 'both'` followed by `rotate: 180` (90° CW in transformations.js)
const transform = new TransformBuilder()
  .flipBoth()
  .clockwise90()
  .build()

const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount,
  reverseControllerOrder: false,
  transform
})

async function init() {
  for (let i = 0; i < controllerCount; i++) {
    await m.reset(i)
  }
  await m.scroll('HELLO WORLD', {
    scrollIn: true,
    loop: false,
    speed: 100
  })
  await m.reset()
}

init()
