'use strict'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const {Max7219, Transforms, TransformBuilder} = require('..')
const controllerCount = 4
const speed = 50
const m = new Max7219({
  device: '/dev/spidev0.0',
  reverseControllerOrder: false,
  controllerCount,
  transform:Transforms.counterClockwise90,
  font:'cp437'
})

async function init() {

  const heartSprite = 0x0066FFFF7E3C1800n
  const smileSprite = 0x3C42A581A599423Cn
  const transform = new TransformBuilder().rotate(90).build()
  const ccw_transform = new TransformBuilder().rotate(-90).build()
  await m.reset();
  
  // 1. Scroll custom sprites directly
  await m.scroll([transform.apply(heartSprite), Max7219.emptyMatrixBigInt(), transform.apply(smileSprite)], { scrollIn: true, speed , direction:'right'})

  // 2. Mix converted text boards with custom sprites
  const boards = [
    ...m.buildTextBoards('I ', { glyphTransform: Transforms.counterClockwise90, font:'sinclair' }),
    transform.apply(heartSprite),
    ...m.buildTextBoards(' PI')
  ]
  await m.scroll(boards, { scrollIn: true, speed, direction: 'left' })
  
  // 3. Just scroll text with the glyph custom-transformed.
  await m.scroll('HELLO WORLD', { scrollIn: true, speed, glyphTransform:ccw_transform })
}

init()