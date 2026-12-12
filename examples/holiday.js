'use strict'
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
const Max7219 = require('..')
const controllerCount = 4
const rotate = 270

const m = new Max7219({
  font: "cp437",
  device: '/dev/spidev0.0',
  reverseDisplayOrdering: false,
  controllerCount,
  flip: 'none',
  rotate
})

const tree = [
  [0, 0, 1, 0, 0, 0, 0, 0],
  [0, 0, 1, 1, 0, 0, 0, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0, 0, 0],
  [0, 0, 1, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0]
]
const snowflake = [
  [0,0,0,0,1,0,0,0],
  [0,0,1,0,1,0,1,0],
  [0,0,0,1,1,1,0,0],
  [0,1,1,1,1,1,1,1],
  [0,0,0,1,1,1,0,0],
  [0,0,1,0,1,0,1,0],
  [0,0,0,0,1,0,0,0],
  [0,0,0,0,0,0,0,0]
]
	
async function init() {
  await m.reset()
  await m.setIntensity(0)

  await m.set(0, tree)
  if (controllerCount > 1) await m.set(1, snowflake)
  if (controllerCount > 2) await m.set(2, tree)
  if (controllerCount > 3) await m.set(3, snowflake)

  await delay(5000)

  await m.letter(0, 'J')
  if (controllerCount > 1) await m.letter(1, 'o')
  if (controllerCount > 2) await m.letter(2, 'y')
  if (controllerCount > 3) await m.letter(3, '!')
  await delay(5000)

  await m.clear()
  await delay(1000)

  while (true) {
    //await m.reset()
    await m.scroll("Joy To The World!", {
      scrollIn: true,
      loop: false,
      speed: 40,
      scrollIncrement: 1,
      glyphRotate: 0,
      glyphFlip: 'none'
    })
    for (let i = 0; i < controllerCount; i++) {
      await m.clear()
      if (i > 0) await delay(1000)
      await m.display("Joy!", i)
      await delay(1000)
    }
    await m.clear()
    await delay(1000)
    await m.set(0, tree)
    if (controllerCount > 1) await m.set(1, snowflake)
    if (controllerCount > 2) await m.set(2, tree)
    if (controllerCount > 3) await m.set(3, snowflake)
    await delay(5000)
    await m.clear()
    await delay(1000)
  }
}

init()