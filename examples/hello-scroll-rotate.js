'use strict'
const Max7219 = require('..')
const controllerCount = 4

const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount,
  rotate:270,
  reverseDisplayOrder:true
})

async function init() {
  await m.reset()
  await m.scroll('HELLO WORLD', {
    scrollIn: true,
    loop: false,
    speed: 100,
    glyphRotate: 90
  })
  await m.reset()
}

init()