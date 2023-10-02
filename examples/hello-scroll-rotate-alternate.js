'use strict'
const Max7219 = require('..')
const controllerCount = 4

const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount,
  reverseDisplayOrdering: false
})

async function init() {
  await m.reset()
  await m.scroll('HELLO WORLD', {
    scrollIn: true,
    loop: false,
    speed: 100,
    glyphRotate: 90,
    glpyhFlip: 'vertical'
  })
  await m.reset()
}

init()