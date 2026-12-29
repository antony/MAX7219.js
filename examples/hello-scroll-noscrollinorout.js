'use strict'
const { Max7219, Transforms } = require('..')
const controllerCount = 4
const speed = 40
const scrollIn = false
const scrollOut = false
const scrollIncrement = 1
const font = 'cp437'

const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount,
  font,
  transform: Transforms.counterClockwise90
})

async function init() {
  await m.reset()
  await m.setIntensity(2)
  for (let i = 0; i < 3; i++) {
    await m.scroll('HELLO WORLD', {
      scrollIn,
      scrollOut,
      scrollIncrement,
      speed
    })
    await m.scroll('HELLO WORLD', {
      scrollIn,
      scrollOut,
      scrollIncrement,
      speed,
      direction:'right'
    })
  }
}

init()
