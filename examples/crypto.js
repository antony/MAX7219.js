'use strict'
const fetch = require('node-fetch')
const {Max7219, Transforms} = require('..')
const controllerCount = 4

const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount,
  transform: Transforms.counterClockwise90
})

async function latest() {
  const res = await fetch('https://min-api.cryptocompare.com/data/price?fsym=ETH&tsyms=USD')
  const body = await res.json()
  return body.USD.toString().split('.')[0].split('')
}

async function init() {
  await m.reset()
  await m.letter(0, '$')

  setInterval(async () => {
    const digits = await latest()

    if (controllerCount > 1) await m.letter(1, digits[0])
    if (controllerCount > 2) await m.letter(2, digits[1])
    if (controllerCount > 3) await m.letter(3, digits[2])
  }, 15000)
}

init()