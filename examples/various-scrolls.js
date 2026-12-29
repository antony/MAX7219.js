'use strict'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const {Max7219, Transforms, Bitboard8x8, getFont} = require('..')
const controllerCount = 4

const m = new Max7219({
  device: '/dev/spidev0.0',
  reverseControllerOrder: false,
  controllerCount,
  transform:Transforms.counterClockwise90,
  font:'cp437'
})

async function testScrollLeft(scrollIncrement = 1) {
    m.reverseControllerOrder = false
    await m.reset()
    //console.log('scroll-left')
    await m.scroll('HELLO WORLD', {
      scrollIn: true,
      scrollIncrement,
      loop: false,
      speed: scrollIncrement === 1 ? 50 : 500,
      direction:'left'
    })
    await sleep(1000)
}

async function testScrollRight(scrollIncrement = 1) {
    m.reverseControllerOrder = false
    await m.reset()
    //console.log('scroll-right')
    await m.scroll('HELLO WORLD', {
      scrollIn: true,
      scrollIncrement,
      loop: false,
      speed: scrollIncrement === 1 ? 50 : 500,
      direction:'right'
    })
    await sleep(1000)
}

async function testScrollLeftReversed(scrollIncrement = 1) {
    m.reverseControllerOrder = true
    await m.reset()
    //console.log('scroll-left-reversed')
    await m.scroll('HELLO WORLD', {
      scrollIn: true,
      scrollIncrement,
      loop: false,
      speed: scrollIncrement === 1 ? 50 : 500,
      transform:Transforms.rotate180,
      direction:'left',
      font:'sinclair'
    })
    await sleep(1000)
}

async function testScrollRightReversed(scrollIncrement = 1) {
    m.reverseControllerOrder = true
    await m.reset()
    //console.log('scroll-right-reversed')
    await m.scroll('HELLO WORLD', {
      scrollIn: true,
      scrollIncrement,
      loop: false,
      speed: scrollIncrement === 1 ? 50 : 500,
      transform:Transforms.rotate180,
      direction:'right',
      font:'sinclair'
    })
    await sleep(1000)
}

async function sequence() {
    await testScrollLeft()
    await testScrollRight()
    await testScrollLeftReversed()
    await testScrollRightReversed()
    await testScrollLeft(8)
    await testScrollRight(8)
    await testScrollLeftReversed(8)
    await testScrollRightReversed(8)
}
sequence()
