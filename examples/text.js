'use strict'

const { Max7219, TransformBuilder } = require('..')
const controllerCount = 4

// Legacy `flip: 'both'` followed by default `rotate: 0` (270° CW / 90° CCW in transformations.js)
const transform = new TransformBuilder()
  .flipBoth()
  .counterClockwise90()
  .build()

const m = new Max7219({
  device: '/dev/spidev0.0',
  reverseControllerOrder: true,
  controllerCount,
  transform
})

async function init() {
  await m.reset()
  await m.letter(0, 'M')
  if (controllerCount > 1) await m.letter(1, 'E')
  if (controllerCount > 2) await m.letter(2, 'A')
  if (controllerCount > 3) await m.letter(3, 'K')
}

init()
