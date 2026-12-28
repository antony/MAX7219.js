'use strict'

const { Max7219, Transforms, Renderer, Animator } = require('..')
const controllerCount = 4

const m = new Max7219({
  device: '/dev/spidev0.0',
  font: 'cp437',
  controllerCount,
  transform: Transforms.counterClockwise90,
  reverseControllerOrder: false
})

const alien1 = [
  0x985cb65f5fb65c98n,
  0x18dc365f5f36dc18n
]

const alien2 = [
  0x98bc663e3e66bc98n,
  0x0c1ef31f1ff31e0cn
]

const alien3 = [
  0x783cf73c3cf73c78n,
  0x1ebc773c3c77bc1en
]

const alien4 = [
  0x000a1f1f5b1b0e04n,
  0x040a1b1fdf1b0a04n,
  0x040e1b1b9f1f0a00n,
  0x000e1f1b1b1f0e00n
]

async function init () {
  const frameTransform = null // Transforms.clockwise90
  await m.reset()

  const renderers = [
    new Renderer(m, 0, alien1, { transform: frameTransform })
  ]

  if (controllerCount > 1) {
    renderers.push(new Renderer(m, 1, alien2, { transform: frameTransform }))
  }
  if (controllerCount > 2) {
    renderers.push(new Renderer(m, 2, alien3, { transform: frameTransform }))
  }
  if (controllerCount > 3) {
    renderers.push(new Renderer(m, 3, alien4, { transform: frameTransform }))
  }

  const animator = new Animator(renderers, { duration: 500 })
  animator.start()
}

init()
