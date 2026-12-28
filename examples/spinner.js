'use strict'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const { Max7219, Transforms, TransformBuilder, Renderer, Animator } = require('..')

const controllerCount = 4

// An 8x8 2D array of bits (1s and 0s) — e.g., an upward arrow
const arrowGrid = [
  [0, 0, 0, 1, 1, 0, 0, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 0],
  [1, 1, 0, 1, 1, 0, 1, 1],
  [0, 0, 0, 1, 1, 0, 0, 0],
  [0, 0, 0, 1, 1, 0, 0, 0],
  [0, 0, 0, 1, 1, 0, 0, 0],
  [0, 0, 0, 1, 1, 0, 0, 0]
]

// 1. Convert the 8x8 2D array into a 64-bit BigInt bitboard
const arrowBoard = Max7219.convertToBigInt(arrowGrid)
// (Alternatively: const { board: arrowBoard } = Bitboard8x8.detectAndParseBitboard(arrowGrid))

// 2. Apply a built-in preset from Transforms (e.g., rotate 90° clockwise)
const rightArrow = Transforms.rotate90.apply(arrowBoard)

// 3. Or chain multiple transformations together with TransformBuilder
const customTransform = new TransformBuilder().rotate(90).flipHorizontal().build()
const transformedBoard = customTransform.apply(arrowBoard)

async function run () {
  const matrix = new Max7219({
    device: '/dev/spidev0.0',
    controllerCount
  })
  await matrix.reset()

  // Pass the raw 8x8 2D array directly to set() with a one-off transform
  await matrix.set(0, arrowGrid, {
    transform: Transforms.counterClockwise90
  })
  await sleep(1000)

  // Build a 4-direction spinning sequence from the single 2D array
  const spinBoards = [
    arrowBoard,
    rightArrow,
    Transforms.rotate180.apply(arrowBoard),
    Transforms.counterClockwise90.apply(arrowBoard)
  ]

  // Bind Renderers across all 4 controllers using the same board sequence with staggered start offsets
  const renderers = [
    new Renderer(matrix, 0, spinBoards, { startIndex: 0 }),
    new Renderer(matrix, 1, spinBoards, { startIndex: 1 }),
    new Renderer(matrix, 2, spinBoards, { startIndex: 2 }),
    new Renderer(matrix, 3, spinBoards, { startIndex: 3 })
  ]

  const spinner = new Animator(renderers, { duration: 200 })

  await spinner.playOnce()
  await sleep(2000)
  spinner.start()
  await sleep(2000)
  spinner.pause()
  await sleep(2000)
  spinner.resume()
  await sleep(2000)
  spinner.stop()
}

run()
