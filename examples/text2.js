'use strict'

const { Max7219, Transforms } = require('..')
const controllerCount = 4

const m = new Max7219({
  device: '/dev/spidev0.0',
  reverseControllerOrder: false,
  controllerCount,
  transform: Transforms.counterClockwise90
})

async function init() {
  await m.reset()
  await m.letter(0, 'M')
  if (controllerCount > 1) await m.letter(1, 'E')
  if (controllerCount > 2) await m.letter(2, 'A')
  if (controllerCount > 3) await m.letter(3, 'K')
}

init()
