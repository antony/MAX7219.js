'use strict'
const Max7219 = require('..')
const controllerCount = 4
const rotate = 270

const m = new Max7219({
  device: '/dev/spidev0.0',
  font: "cp437",
  controllerCount,
  flip: 'none',
  rotate,
  reverseDisplayOrdering: false
})

//-----------------------------------------------
// These matrices were generated using:
// https://xantorohara.github.io/led-matrix-editor/
// Specifically, set the output to 'as byte arrays'
// and drawn directly from this page which means they are rotated counter-clockwise by 90 degrees.
// To use the values generated, one must specifiy a rotate of 90 degrees more than what is specified for matrix.
//-----------------------------------------------

const alien1 = [
  // First frame for alien #1
  [0b00011000, 0b00111100, 0b01111110, 0b11011011, 0b11111111, 0b00100100, 0b01011010, 0b10100101],
  // Second frame for alien #1
  [0b00011000, 0b00111100, 0b01111110, 0b11011011, 0b11111111, 0b00100100, 0b01011010, 0b01000010]
]

const alien2 = [
  // First frame for alien #2
  [0b00000000, 0b00111100, 0b01111110, 0b11011011, 0b11011011, 0b01111110, 0b00100100, 0b11000011],
  // Second frame for alien #2
  [0b00111100, 0b01111110, 0b11011011, 0b11011011, 0b01111110, 0b00100100, 0b00100100, 0b00100100]
]

const alien3 = [
  // First frame for alien #3
  [0b00100100, 0b00100100, 0b01111110, 0b11011011, 0b11111111, 0b11111111, 0b10100101, 0b00100100],
  // Second frame for alien #3
  [0b00100100, 0b10100101, 0b11111111, 0b11011011, 0b11111111, 0b01111110, 0b00100100, 0b01000010]
]

const alien4 = [
  // First frame for alien #4
  [0b00111100, 0b01111110, 0b00110011, 0b01111110, 0b00111100, 0b00000000, 0b00001000, 0b00000000],
  // Second frame for alien #4
  [0b00111100, 0b01111110, 0b10011001, 0b01111110, 0b00111100, 0b00000000, 0b00001000, 0b00001000],
  // Third frame for alien #4 (NOT a repeat of frame 1)
  [0b00111100, 0b01111110, 0b11001100, 0b01111110, 0b00111100, 0b00000000, 0b00000000, 0b00001000],
  // Fourth frame for alien #4 (NOT a repeat of frame 2)
  [0b00111100, 0b01111110, 0b01100110, 0b01111110, 0b00111100, 0b00000000, 0b00000000, 0b00000000]
]

class Animator {
  constructor(max7219, controllerId, duration, frames, rotate) {
    this.max7219 = max7219
    this.controllerId = controllerId
    this.duration = duration
    this.originalFrames = frames
    this.rotate = rotate
    this.frames = [...this.originalFrames]
    this.interval = null
  }

  static async animate(animator) {
    const controllerId = animator.controllerId
    const max7219 = animator.max7219
    // display first frame in the array
    const toDisplay = animator.frames[0]
    await max7219.set(controllerId, toDisplay, {
      rotate: animator.rotate
    })
    // move displayed frame to the end
    const displayed = animator.frames.shift()
    animator.frames.push(displayed)
  }

  start() {
    this.stop()
    this.frames = [...this.originalFrames]
    Animator.animate(this)
    this.interval = setInterval(Animator.animate, this.duration, this)
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
  }
}

async function init() {
  const matrixRotate = (rotate + 90) % 360
  await m.reset()
  let animators = []
  let animator
  animator = new Animator(m, 0, 500, alien1, matrixRotate)
  animators.push(animator)
  if (controllerCount > 1) {
    animator = new Animator(m, 1, 500, alien2, matrixRotate)
    animators.push(animator)
  }
  if (controllerCount > 2) {
    animator = new Animator(m, 2, 500, alien3, matrixRotate)
    animators.push(animator)
  }
  if (controllerCount > 3) {
    animator = new Animator(m, 3, 250, alien4, matrixRotate)
    animators.push(animator)
  }
  animators.forEach(e => e.start())
}

init()