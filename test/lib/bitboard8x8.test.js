'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')

const bb = require('../../lib/bitboard8x8')

const SAMPLE_BOARD = 0x1020304050607080n

const SAMPLE_MATRIX_MSB = [
  [0, 0, 0, 1, 0, 0, 0, 0], // 0x10
  [0, 0, 1, 0, 0, 0, 0, 0], // 0x20
  [0, 0, 1, 1, 0, 0, 0, 0], // 0x30
  [0, 1, 0, 0, 0, 0, 0, 0], // 0x40
  [0, 1, 0, 1, 0, 0, 0, 0], // 0x50
  [0, 1, 1, 0, 0, 0, 0, 0], // 0x60
  [0, 1, 1, 1, 0, 0, 0, 0], // 0x70
  [1, 0, 0, 0, 0, 0, 0, 0]  // 0x80
]

const SAMPLE_MATRIX_LSB = [
  [0, 0, 0, 0, 0, 0, 0, 1], // 0x80
  [0, 0, 0, 0, 1, 1, 1, 0], // 0x70
  [0, 0, 0, 0, 0, 1, 1, 0], // 0x60
  [0, 0, 0, 0, 1, 0, 1, 0], // 0x50
  [0, 0, 0, 0, 0, 0, 1, 0], // 0x40
  [0, 0, 0, 0, 1, 1, 0, 0], // 0x30
  [0, 0, 0, 0, 0, 1, 0, 0], // 0x20
  [0, 0, 0, 0, 1, 0, 0, 0]  // 0x10
]

describe('bitboard8x8.js', () => {
  describe('64-bit BigInt and 2D matrix transformations', () => {
    it('matches 2D matrix transforms across all 8 dihedral group operations', () => {
      assert.deepEqual(
        bb.bigIntToMatrixMSB(bb.transposeBigInt(SAMPLE_BOARD)),
        SAMPLE_MATRIX_MSB[0].map((_, c) => SAMPLE_MATRIX_MSB.map(r => r[c]))
      )
      assert.deepEqual(
        bb.bigIntToMatrixMSB(bb.flipHorizontalBigInt(SAMPLE_BOARD)),
        bb.flipHorizontalMatrix(SAMPLE_MATRIX_MSB)
      )
      assert.deepEqual(
        bb.bigIntToMatrixMSB(bb.flipVerticalBigInt(SAMPLE_BOARD)),
        bb.flipVerticalMatrix(SAMPLE_MATRIX_MSB)
      )
      assert.deepEqual(
        bb.bigIntToMatrixMSB(bb.flipBothBigInt(SAMPLE_BOARD)),
        bb.flipBothMatrix(SAMPLE_MATRIX_MSB)
      )
      assert.deepEqual(
        bb.bigIntToMatrixMSB(bb.rotate90ClockwiseBigInt(SAMPLE_BOARD)),
        bb.rotate90ClockwiseMatrix(SAMPLE_MATRIX_MSB)
      )
      assert.deepEqual(
        bb.bigIntToMatrixMSB(bb.rotate90CounterClockwiseBigInt(SAMPLE_BOARD)),
        bb.rotate90CounterClockwiseMatrix(SAMPLE_MATRIX_MSB)
      )
      assert.deepEqual(
        bb.bigIntToMatrixMSB(bb.rotate180BigInt(SAMPLE_BOARD)),
        bb.rotate180Matrix(SAMPLE_MATRIX_MSB)
      )
    })

    it('satisfies algebraic group identities', () => {
      assert.equal(bb.transposeBigInt(bb.transposeBigInt(SAMPLE_BOARD)), SAMPLE_BOARD)
      assert.equal(bb.flipHorizontalBigInt(bb.flipHorizontalBigInt(SAMPLE_BOARD)), SAMPLE_BOARD)
      assert.equal(bb.flipVerticalBigInt(bb.flipVerticalBigInt(SAMPLE_BOARD)), SAMPLE_BOARD)
      assert.equal(bb.rotate180BigInt(bb.rotate180BigInt(SAMPLE_BOARD)), SAMPLE_BOARD)
      assert.equal(
        bb.rotate90ClockwiseBigInt(bb.rotate90CounterClockwiseBigInt(SAMPLE_BOARD)),
        SAMPLE_BOARD
      )
    })
  })

  describe('serializers and deserializers (MSB & LSB)', () => {
    it('round-trips numberRows, hexRows, binaryRows, matrix, booleanMatrix, mixedRows, and byte arrays', () => {
      // MSB round-trips
      const numRowsMSB = bb.bigIntToNumberRowsMSB(SAMPLE_BOARD)
      assert.deepEqual(numRowsMSB, [0x10, 0x20, 0x30, 0x40, 0x50, 0x60, 0x70, 0x80])
      assert.equal(bb.rowsToBigIntMSB(numRowsMSB), SAMPLE_BOARD)

      const hexRowsMSBUpper = bb.bigIntToHexRowsMSB(SAMPLE_BOARD, true)
      const hexRowsMSBLower = bb.bigIntToHexRowsMSB(SAMPLE_BOARD, false)
      assert.deepEqual(hexRowsMSBUpper, ['0x10', '0x20', '0x30', '0x40', '0x50', '0x60', '0x70', '0x80'])
      assert.deepEqual(hexRowsMSBLower, ['0x10', '0x20', '0x30', '0x40', '0x50', '0x60', '0x70', '0x80'])
      assert.equal(bb.hexRowsToBigIntMSB(hexRowsMSBUpper), SAMPLE_BOARD)

      const binRowsMSB = bb.bigIntToBinaryRowsMSB(SAMPLE_BOARD)
      assert.equal(bb.binaryRowsToBigIntMSB(binRowsMSB), SAMPLE_BOARD)

      assert.deepEqual(bb.bigIntToMatrixMSB(SAMPLE_BOARD), SAMPLE_MATRIX_MSB)
      assert.equal(bb.matrixToBigIntMSB(SAMPLE_MATRIX_MSB), SAMPLE_BOARD)

      const boolMatMSB = bb.bigIntToBooleanMatrixMSB(SAMPLE_BOARD)
      assert.equal(bb.booleanMatrixToBigIntMSB(boolMatMSB), SAMPLE_BOARD)

      // LSB round-trips
      const numRowsLSB = bb.bigIntToNumberRows(SAMPLE_BOARD)
      assert.deepEqual(numRowsLSB, [0x80, 0x70, 0x60, 0x50, 0x40, 0x30, 0x20, 0x10])
      assert.equal(bb.rowsToBigInt(numRowsLSB), SAMPLE_BOARD)

      const hexRowsLSBUpper = bb.bigIntToHexRows(SAMPLE_BOARD, true)
      const hexRowsLSBLower = bb.bigIntToHexRows(SAMPLE_BOARD, false)
      assert.deepEqual(hexRowsLSBUpper, ['0x80', '0x70', '0x60', '0x50', '0x40', '0x30', '0x20', '0x10'])
      assert.deepEqual(hexRowsLSBLower, ['0x80', '0x70', '0x60', '0x50', '0x40', '0x30', '0x20', '0x10'])
      assert.equal(bb.hexRowsToBigInt(hexRowsLSBUpper), SAMPLE_BOARD)

      const binRowsLSB = bb.bigIntToBinaryRows(SAMPLE_BOARD)
      assert.equal(bb.binaryRowsToBigInt(binRowsLSB), SAMPLE_BOARD)

      assert.deepEqual(bb.bigIntToMatrix(SAMPLE_BOARD), SAMPLE_MATRIX_LSB)
      assert.equal(bb.matrixToBigInt(SAMPLE_MATRIX_LSB), SAMPLE_BOARD)

      const boolMatLSB = bb.bigIntToBooleanMatrix(SAMPLE_BOARD)
      assert.equal(bb.booleanMatrixToBigInt(boolMatLSB), SAMPLE_BOARD)

      // Byte arrays
      assert.deepEqual(bb.bigInt64ToByteArrayMSB(SAMPLE_BOARD), [0x10, 0x20, 0x30, 0x40, 0x50, 0x60, 0x70, 0x80])
      assert.deepEqual(bb.bigInt64ToByteArrayLSB(SAMPLE_BOARD), [0x80, 0x70, 0x60, 0x50, 0x40, 0x30, 0x20, 0x10])

      // Mixed rows (MSB and LSB)
      const mixedMSB = [
        0x10,
        '0x20',
        '0b00110000',
        '64',
        [0, 1, 0, 1, 0, 0, 0, 0],
        [false, true, true, false, false, false, false, false],
        [0, true, 1, 1, 0, 0, 0, 0],
        0x80
      ]
      assert.equal(bb.mixedRowsToBigIntMSB(mixedMSB), SAMPLE_BOARD)

      const mixedLSB = [
        0x80,
        '0x70',
        '0b01100000',
        '80',
        [0, 0, 0, 0, 0, 0, 1, 0],
        [false, false, false, false, true, true, false, false],
        [0, 0, 0, 0, 0, true, 0, 0],
        0x10
      ]
      assert.equal(bb.mixedRowsToBigInt(mixedLSB), SAMPLE_BOARD)

      // Lenient mixed rows (> 8 columns sliced to 8)
      const wideMixedMSB = mixedMSB.map(r => (Array.isArray(r) ? [...r, 1, 1] : r))
      assert.equal(bb.mixedRowsToBigIntMSB(wideMixedMSB, { lenient: true }), SAMPLE_BOARD)
    })

    it('validates board bounds, row lengths, matrix dimensions, and cell types', () => {
      // validateBoardBigInt
      assert.throws(() => bb.bigIntToNumberRows('not-bigint'), TypeError)
      assert.throws(() => bb.bigIntToNumberRows(-1n), RangeError)
      assert.throws(() => bb.bigIntToNumberRows(0x10000000000000000n), RangeError)

      // validateRowsArray (including nullish optional chaining)
      assert.throws(() => bb.rowsToBigInt(null), RangeError)
      assert.throws(() => bb.rowsToBigInt(undefined), RangeError)
      assert.throws(() => bb.rowsToBigInt([1, 2, 3]), RangeError)

      // validateMatrix (including nullish and non-nullish inner row length checks)
      assert.throws(() => bb.matrixToBigInt(null), RangeError)
      assert.throws(() => bb.matrixToBigInt([[0, 0, 0]]), RangeError)
      assert.throws(() => bb.matrixToBigInt([null, ...SAMPLE_MATRIX_MSB.slice(1)]), RangeError)
      assert.throws(() => bb.matrixToBigInt([[0, 0, 0], ...SAMPLE_MATRIX_MSB.slice(1)]), RangeError)

      // parseValidatedByte
      assert.throws(() => bb.rowsToBigInt([1.5, 0, 0, 0, 0, 0, 0, 0]), TypeError)
      assert.throws(() => bb.rowsToBigInt([{}, 0, 0, 0, 0, 0, 0, 0]), TypeError)
      assert.throws(() => bb.rowsToBigInt(['not-a-number', 0, 0, 0, 0, 0, 0, 0]), TypeError)
      assert.throws(() => bb.rowsToBigInt(['0xnothex', 0, 0, 0, 0, 0, 0, 0]), TypeError)
      assert.throws(() => bb.rowsToBigInt([256, 0, 0, 0, 0, 0, 0, 0]), RangeError)
      assert.throws(() => bb.rowsToBigInt([-1, 0, 0, 0, 0, 0, 0, 0]), RangeError)
      assert.throws(() => bb.rowsToBigInt(['0x1FF', 0, 0, 0, 0, 0, 0, 0]), RangeError)
      assert.throws(() => bb.hexRowsToBigInt(['10', '20', '30', '40', '50', '60', '70', '80']), TypeError)
      assert.throws(() => bb.binaryRowsToBigInt(['1010', '0b0', '0b0', '0b0', '0b0', '0b0', '0b0', '0b0']), TypeError)

      // matrixToBigInt / matrixToBigIntMSB / booleanMatrixToBigInt / booleanMatrixToBigIntMSB cell errors
      const badBitMat = SAMPLE_MATRIX_MSB.map(r => r.slice())
      badBitMat[0][0] = 2
      assert.throws(() => bb.matrixToBigInt(badBitMat), RangeError)
      assert.throws(() => bb.matrixToBigIntMSB(badBitMat), RangeError)

      const badBoolMat = bb.bigIntToBooleanMatrixMSB(SAMPLE_BOARD)
      badBoolMat[0][0] = 1
      assert.throws(() => bb.booleanMatrixToBigInt(badBoolMat), TypeError)
      assert.throws(() => bb.booleanMatrixToBigIntMSB(badBoolMat), TypeError)

      // parseFlexibleRowByte errors
      assert.throws(
        () => bb.mixedRowsToBigInt([[0, 1], 0, 0, 0, 0, 0, 0, 0]),
        RangeError
      )
      assert.throws(
        () => bb.mixedRowsToBigInt([[0, 1], 0, 0, 0, 0, 0, 0, 0], { lenient: true }),
        RangeError
      )
      assert.throws(
        () => bb.mixedRowsToBigInt([[0, 1, 0, 0, 0, 0, 0, 2], 0, 0, 0, 0, 0, 0, 0]),
        TypeError
      )
    })
  })

  describe('detectAndParseBitboard and JSON persistence', () => {
    it('detects all 7 supported bitboard formats (requiring 0x prefix for hex64 and allowing optional trailing n)', () => {
      // 1. hex64 (requires 0x prefix, optional trailing n, and JSON-quoted string)
      assert.deepEqual(bb.detectAndParseBitboard('0x4080001008010004'), {
        format: 'hex64',
        board: 0x4080001008010004n
      })
      assert.deepEqual(bb.detectAndParseBitboard('0x4080001008010004n'), {
        format: 'hex64',
        board: 0x4080001008010004n
      })
      assert.deepEqual(bb.detectAndParseBitboard('"0x4080001008010004n"'), {
        format: 'hex64',
        board: 0x4080001008010004n
      })
      assert.throws(() => bb.detectAndParseBitboard('4080001008010004'), TypeError)
      assert.throws(() => bb.detectAndParseBitboard('4080001008010004n'), TypeError)
      assert.throws(() => bb.detectAndParseBitboard('not-a-bitboard'), TypeError)

      // 2. matrix (MSB, LSB, JSON array string, and lenient >8x8 crop)
      assert.deepEqual(bb.detectAndParseBitboard(SAMPLE_MATRIX_MSB), {
        format: 'matrix',
        board: SAMPLE_BOARD
      })
      assert.deepEqual(bb.detectAndParseBitboard(SAMPLE_MATRIX_LSB, { msb: false }), {
        format: 'matrix',
        board: SAMPLE_BOARD
      })
      assert.deepEqual(bb.detectAndParseBitboard(JSON.stringify(SAMPLE_MATRIX_MSB)), {
        format: 'matrix',
        board: SAMPLE_BOARD
      })
      const oversizedBitMat = [...SAMPLE_MATRIX_MSB.map(r => [...r, 1]), [1, 1, 1, 1, 1, 1, 1, 1, 1]]
      assert.deepEqual(bb.detectAndParseBitboard(oversizedBitMat, { lenient: true }), {
        format: 'matrix',
        board: SAMPLE_BOARD
      })

      // 3. booleanMatrix (MSB, LSB, and lenient >8x8 crop)
      const boolMatMSB = bb.bigIntToBooleanMatrixMSB(SAMPLE_BOARD)
      const boolMatLSB = bb.bigIntToBooleanMatrix(SAMPLE_BOARD)
      assert.deepEqual(bb.detectAndParseBitboard(boolMatMSB), {
        format: 'booleanMatrix',
        board: SAMPLE_BOARD
      })
      assert.deepEqual(bb.detectAndParseBitboard(boolMatLSB, { msb: false }), {
        format: 'booleanMatrix',
        board: SAMPLE_BOARD
      })
      const oversizedBoolMat = [
        ...boolMatMSB.map(r => [...r, true]),
        [true, true, true, true, true, true, true, true, true]
      ]
      assert.deepEqual(bb.detectAndParseBitboard(oversizedBoolMat, { lenient: true }), {
        format: 'booleanMatrix',
        board: SAMPLE_BOARD
      })

      // 4. hexRows (MSB & LSB)
      const hexMSB = bb.bigIntToHexRowsMSB(SAMPLE_BOARD)
      const hexLSB = bb.bigIntToHexRows(SAMPLE_BOARD)
      assert.deepEqual(bb.detectAndParseBitboard(hexMSB), {
        format: 'hexRows',
        board: SAMPLE_BOARD
      })
      assert.deepEqual(bb.detectAndParseBitboard(hexLSB, { msb: false }), {
        format: 'hexRows',
        board: SAMPLE_BOARD
      })

      // 5. binaryRows (MSB & LSB)
      const binMSB = bb.bigIntToBinaryRowsMSB(SAMPLE_BOARD)
      const binLSB = bb.bigIntToBinaryRows(SAMPLE_BOARD)
      assert.deepEqual(bb.detectAndParseBitboard(binMSB), {
        format: 'binaryRows',
        board: SAMPLE_BOARD
      })
      assert.deepEqual(bb.detectAndParseBitboard(binLSB, { msb: false }), {
        format: 'binaryRows',
        board: SAMPLE_BOARD
      })

      // 6. numberRows (MSB & LSB)
      const numMSB = bb.bigIntToNumberRowsMSB(SAMPLE_BOARD)
      const numLSB = bb.bigIntToNumberRows(SAMPLE_BOARD)
      assert.deepEqual(bb.detectAndParseBitboard(numMSB), {
        format: 'numberRows',
        board: SAMPLE_BOARD
      })
      assert.deepEqual(bb.detectAndParseBitboard(numLSB, { msb: false }), {
        format: 'numberRows',
        board: SAMPLE_BOARD
      })

      // 7. mixedRows (MSB & LSB)
      const mixedMSB = [0x10, '0x20', '0b00110000', '64', SAMPLE_MATRIX_MSB[4], boolMatMSB[5], 0x70, 0x80]
      const mixedLSB = [0x80, '0x70', '0b01100000', '80', SAMPLE_MATRIX_LSB[4], boolMatLSB[5], 0x20, 0x10]
      assert.deepEqual(bb.detectAndParseBitboard(mixedMSB), {
        format: 'mixedRows',
        board: SAMPLE_BOARD
      })
      assert.deepEqual(bb.detectAndParseBitboard(mixedLSB, { msb: false }), {
        format: 'mixedRows',
        board: SAMPLE_BOARD
      })

      // Unsupported shapes and types (including lenient short-row checks across bit, boolean, and flexible rows)
      assert.throws(
        () => bb.detectAndParseBitboard([[0, 1], ...SAMPLE_MATRIX_MSB], { lenient: true }),
        RangeError
      )
      assert.throws(
        () => bb.detectAndParseBitboard([[true, false], ...boolMatMSB], { lenient: true }),
        RangeError
      )
      assert.throws(
        () => bb.detectAndParseBitboard([[0, 1], 0, 0, 0, 0, 0, 0, 0], { lenient: true }),
        TypeError
      )
      assert.throws(
        () => bb.detectAndParseBitboard(['bad', 0, 0, 0, 0, 0, 0, 0]),
        TypeError
      )
      assert.throws(() => bb.detectAndParseBitboard(12345), TypeError)
    })

    it('stringifies and parses JSON documents with embedded BigInts, strict mode, and malformed checks', () => {
      const payload = {
        name: 'demo',
        empty: null,
        tags: [],
        labels: ['a', 'b'],
        board: SAMPLE_BOARD
      }

      const json = bb.stringifyBitboardJSON(payload)
      const parsed = bb.parseBitboardJSON(json)

      assert.equal(parsed.name, 'demo')
      assert.equal(parsed.empty, null)
      assert.deepEqual(parsed.tags, [])
      assert.deepEqual(parsed.labels, ['a', 'b'])
      assert.equal(parsed.board, SAMPLE_BOARD)

      // Strict mode revives arrays directly as bitboards and rejects non-board arrays
      assert.equal(bb.parseBitboardJSON(JSON.stringify(SAMPLE_MATRIX_MSB), { strict: true }), SAMPLE_BOARD)
      assert.throws(() => bb.parseBitboardJSON(JSON.stringify(['a', 'b']), { strict: true }), RangeError)

      // Lenient mode bypasses assertNotMalformedBoard
      const lenientParsed = bb.parseBitboardJSON(JSON.stringify({ truncatedHex: ['0x01', '0x02'] }), {
        lenient: true
      })
      assert.deepEqual(lenientParsed, { truncatedHex: ['0x01', '0x02'] })

      // Non-board 8-element arrays where inner rows are valid 8-element numberRows revive each row
      const nonBitMatrix = Array.from({ length: 8 }, () => [0, 0, 0, 0, 0, 0, 0, 2])
      assert.deepEqual(
        bb.parseBitboardJSON(JSON.stringify(nonBitMatrix)),
        [2n, 2n, 2n, 2n, 2n, 2n, 2n, 2n]
      )

      // Malformed bitboard detection in non-strict mode
      assert.throws(
        () => bb.parseBitboardJSON(JSON.stringify({ badHexLen: ['0x01', '0x02'] })),
        RangeError
      )
      assert.throws(
        () => bb.parseBitboardJSON(JSON.stringify({ badRowCount: SAMPLE_MATRIX_MSB.slice(0, 7) })),
        RangeError
      )
      assert.throws(
        () =>
          bb.parseBitboardJSON(
            JSON.stringify({ badColCount: [[0, 1], ...SAMPLE_MATRIX_MSB.slice(1)] })
          ),
        RangeError
      )
      assert.throws(
        () =>
          bb.parseBitboardJSON(
            JSON.stringify({ badNumRow: [0, 1, 2, 3, 4, 5, 6, 300] })
          ),
        RangeError
      )
    })
  })
})
