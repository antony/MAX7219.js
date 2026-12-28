'use strict'
/**
 * bitboard8x8.js
 * High-performance 8x8 bitboard (64-bit BigInt) and 2D matrix transformations,
 * validators, parsers, serializers, and JSON persistence utilities.
 */

const MAX_UINT64 = 0xFFFFFFFFFFFFFFFFn;

/**
 * @typedef {"hex64"|"hexRows"|"binaryRows"|"numberRows"|"matrix"|"booleanMatrix"|"mixedRows"} BitboardFormat
 */

/**
 * @typedef {Object} DetectedBitboard
 * @property {BitboardFormat} format - Detected input serialization format.
 * @property {bigint} board - Parsed 64-bit unsigned BigInt bitboard.
 */

/**
 * @typedef {Object} DetectOptions
 * @property {boolean} [msb=true] - Interprets rows/bits in MSB-first order when true, or LSB-first when false.
 * @property {boolean} [lenient=false] - Automatically crops matrices larger than 8x8 (e.g., 8x9) to their top-left 8x8 slice.
 */

/**
 * @typedef {DetectOptions} ParseJSONOptions
 * @property {boolean} [strict=false] - When true, requires every array encountered in the JSON document to be a valid 8-row bitboard.
 */

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validates that a value is a `bigint` within unsigned 64-bit bounds `[0n..0xFFFFFFFFFFFFFFFFn]`.
 *
 * @param {*} board - Value to validate.
 * @throws {TypeError} If `board` is not a `bigint`.
 * @throws {RangeError} If `board` is negative or exceeds 64 bits.
 */
function validateBoardBigInt(board) {
  if (typeof board !== "bigint") {
    throw new TypeError(`Expected a BigInt, received ${typeof board}`);
  }
  if (board < 0n || board > MAX_UINT64) {
    throw new RangeError(`BigInt out of 64-bit unsigned bounds: ${board}`);
  }
}

/**
 * Validates that `rows` is an array of length 8.
 *
 * @param {*} rows - Array to validate.
 * @throws {RangeError} If `rows` is not an array or its length is not 8.
 */
function validateRowsArray(rows) {
  if (!Array.isArray(rows) || rows.length !== 8) {
    throw new RangeError(`Expected an array of 8 rows, received length ${rows?.length}`);
  }
}

/**
 * Validates that `matrix` is an 8x8 2D array.
 *
 * @param {*} matrix - 2D array to validate.
 * @throws {RangeError} If `matrix` does not have 8 rows or any row does not have 8 columns.
 */
function validateMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length !== 8) {
    throw new RangeError(`Expected an 8x8 matrix, received ${matrix?.length} rows`);
  }
  for (let r = 0; r < 8; r++) {
    if (!Array.isArray(matrix[r]) || matrix[r].length !== 8) {
      throw new RangeError(`Expected row ${r} to have length 8, received ${matrix[r]?.length}`);
    }
  }
}

/**
 * Parses and validates a single 8-bit row value from an integer or numeric string (`0x..`, `0b..`, or decimal).
 *
 * @param {number|string} val - Row byte value to parse.
 * @param {string|null} [expectedPrefix=null] - Optional required string prefix (e.g., `"0x"` or `"0b"`).
 * @returns {bigint} Unsigned 8-bit BigInt value `[0n..255n]`.
 * @throws {TypeError} If `val` is not an integer or valid numeric string, or lacks `expectedPrefix`.
 * @throws {RangeError} If the parsed value is outside `[0..255]`.
 */
function parseValidatedByte(val, expectedPrefix = null) {
  let num;

  if (typeof val === "number") {
    if (!Number.isInteger(val)) {
      throw new TypeError(`Row value must be an integer, received: ${val}`);
    }
    num = BigInt(val);
  } else if (typeof val === "string") {
    if (expectedPrefix && !val.startsWith(expectedPrefix)) {
      throw new TypeError(`Expected string prefixed with "${expectedPrefix}", received: "${val}"`);
    }
    try {
      num = BigInt(val);
    } catch {
      throw new TypeError(`Invalid numeric string in row: "${val}"`);
    }
  } else {
    throw new TypeError(`Expected number or string, received ${typeof val}`);
  }

  if (num < 0n || num > 255n) {
    throw new RangeError(`Row value out of bounds: ${val}`);
  }

  return num & 0xFFn;
}

/**
 * Extracts a single byte (`0`–`255`) corresponding to `row` from a 64-bit bitboard.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @param {number} row - Zero-based row index `[0..7]`.
 * @param {boolean} isMSB - True to extract from most-significant byte first (row 0 = bits 56..63).
 * @returns {number} Extracted 8-bit unsigned integer `[0..255]`.
 */
function extractByte(board, row, isMSB) {
  const shift = BigInt((isMSB ? 7 - row : row) * 8);
  return Number((board >> shift) & 0xFFn);
}

// ============================================================================
// 64-BIT BIGINT TRANSFORMATIONS (O(1) Parallel Bitwise Operations)
// ============================================================================

/**
 * Transposes an 8x8 bitboard across its main diagonal in O(1) parallel bitwise steps.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {bigint} Transposed 64-bit bitboard.
 */
function transposeBigInt(board) {
  let x = board;
  let t;

  t = (x ^ (x >> 28n)) & 0x00000000F0F0F0F0n;
  x ^= t ^ (t << 28n);

  t = (x ^ (x >> 14n)) & 0x0000CCCC0000CCCCn;
  x ^= t ^ (t << 14n);

  t = (x ^ (x >> 7n)) & 0x00AA00AA00AA00AAn;
  x ^= t ^ (t << 7n);

  return x;
}

/**
 * Mirrors an 8x8 bitboard horizontally (reverses bit order within each 8-bit row).
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {bigint} Horizontally flipped 64-bit bitboard.
 */
function flipHorizontalBigInt(board) {
  let x = board;
  x = ((x >> 1n) & 0x5555555555555555n) | ((x & 0x5555555555555555n) << 1n);
  x = ((x >> 2n) & 0x3333333333333333n) | ((x & 0x3333333333333333n) << 2n);
  x = ((x >> 4n) & 0x0F0F0F0F0F0F0F0Fn) | ((x & 0x0F0F0F0F0F0F0F0Fn) << 4n);
  return x;
}

/**
 * Mirrors an 8x8 bitboard vertically (reverses the order of the 8 byte rows).
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {bigint} Vertically flipped 64-bit bitboard.
 */
function flipVerticalBigInt(board) {
  let x = board;
  x = ((x >> 8n) & 0x00FF00FF00FF00FFn) | ((x & 0x00FF00FF00FF00FFn) << 8n);
  x = ((x >> 16n) & 0x0000FFFF0000FFFFn) | ((x & 0x0000FFFF0000FFFFn) << 16n);
  x = ((x >> 32n) & 0x00000000FFFFFFFFn) | ((x & 0x00000000FFFFFFFFn) << 32n);
  return x;
}

/**
 * Flips an 8x8 bitboard both horizontally and vertically (equivalent to a 180-degree rotation).
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {bigint} Flipped 64-bit bitboard.
 */
function flipBothBigInt(board) {
  return flipVerticalBigInt(flipHorizontalBigInt(board));
}

/**
 * Rotates an 8x8 bitboard 90 degrees clockwise in O(1) bitwise operations.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {bigint} Rotated 64-bit bitboard.
 */
function rotate90ClockwiseBigInt(board) {
  return transposeBigInt(flipVerticalBigInt(board));
}

/**
 * Rotates an 8x8 bitboard 90 degrees counter-clockwise in O(1) bitwise operations.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {bigint} Rotated 64-bit bitboard.
 */
function rotate90CounterClockwiseBigInt(board) {
  return flipVerticalBigInt(transposeBigInt(board));
}

/**
 * Rotates an 8x8 bitboard 180 degrees.
 *
 * @function
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {bigint} Rotated 64-bit bitboard.
 */
const rotate180BigInt = flipBothBigInt;

// ============================================================================
// 2D MATRIX TRANSFORMATIONS (Immutable)
// ============================================================================

/**
 * Immutably mirrors a 2D matrix horizontally (reverses elements within each row).
 *
 * @param {Array<Array<*>>} matrix - Source 2D matrix.
 * @returns {Array<Array<*>>} New horizontally flipped 2D matrix.
 */
function flipHorizontalMatrix(matrix) {
  return matrix.map(row => row.slice().reverse());
}

/**
 * Immutably mirrors a 2D matrix vertically (reverses row order).
 *
 * @param {Array<Array<*>>} matrix - Source 2D matrix.
 * @returns {Array<Array<*>>} New vertically flipped 2D matrix.
 */
function flipVerticalMatrix(matrix) {
  return matrix.map(row => row.slice()).reverse();
}

/**
 * Immutably flips a 2D matrix both horizontally and vertically (180-degree rotation).
 *
 * @param {Array<Array<*>>} matrix - Source 2D matrix.
 * @returns {Array<Array<*>>} New 180-degree rotated 2D matrix.
 */
function flipBothMatrix(matrix) {
  return matrix.map(row => row.slice().reverse()).reverse();
}

/**
 * Immutably rotates a 2D matrix 90 degrees clockwise.
 *
 * @param {Array<Array<*>>} matrix - Source 2D matrix.
 * @returns {Array<Array<*>>} New 90-degree clockwise rotated 2D matrix.
 */
function rotate90ClockwiseMatrix(matrix) {
  return matrix[0].map((_, colIndex) =>
    matrix.map(row => row[colIndex]).reverse()
  );
}

/**
 * Immutably rotates a 2D matrix 90 degrees counter-clockwise.
 *
 * @param {Array<Array<*>>} matrix - Source 2D matrix.
 * @returns {Array<Array<*>>} New 90-degree counter-clockwise rotated 2D matrix.
 */
function rotate90CounterClockwiseMatrix(matrix) {
  return matrix[0]
    .map((_, colIndex) => matrix.map(row => row[colIndex]))
    .reverse();
}

/**
 * Immutably rotates a 2D matrix 180 degrees.
 *
 * @function
 * @param {Array<Array<*>>} matrix - Source 2D matrix.
 * @returns {Array<Array<*>>} New 180-degree rotated 2D matrix.
 */
const rotate180Matrix = flipBothMatrix;

// ============================================================================
// DESERIALIZERS (Rows / Matrix -> BigInt)
// ============================================================================

/**
 * Converts 8 byte values (`0`–`255` or numeric strings) into a 64-bit BigInt in LSB-first row order.
 *
 * @param {Array<number|string>} rows - Array of 8 byte values.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function rowsToBigInt(rows) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseValidatedByte(rows[r]) << BigInt(r * 8);
  }
  return board;
}

/**
 * Converts 8 byte values (`0`–`255` or numeric strings) into a 64-bit BigInt in MSB-first row order.
 *
 * @param {Array<number|string>} rows - Array of 8 byte values.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function rowsToBigIntMSB(rows) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseValidatedByte(rows[r]) << BigInt((7 - r) * 8);
  }
  return board;
}

/**
 * Converts 8 `"0b..."`-prefixed binary byte strings into a 64-bit BigInt in LSB-first row order.
 *
 * @param {string[]} rows - Array of 8 `"0b..."` binary strings.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function binaryRowsToBigInt(rows) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseValidatedByte(rows[r], "0b") << BigInt(r * 8);
  }
  return board;
}

/**
 * Converts 8 `"0b..."`-prefixed binary byte strings into a 64-bit BigInt in MSB-first row order.
 *
 * @param {string[]} rows - Array of 8 `"0b..."` binary strings.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function binaryRowsToBigIntMSB(rows) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseValidatedByte(rows[r], "0b") << BigInt((7 - r) * 8);
  }
  return board;
}

/**
 * Converts 8 `"0x..."`-prefixed hexadecimal byte strings into a 64-bit BigInt in LSB-first row order.
 *
 * @param {string[]} rows - Array of 8 `"0x..."` hex strings.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function hexRowsToBigInt(rows) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseValidatedByte(rows[r], "0x") << BigInt(r * 8);
  }
  return board;
}

/**
 * Converts 8 `"0x..."`-prefixed hexadecimal byte strings into a 64-bit BigInt in MSB-first row order.
 *
 * @param {string[]} rows - Array of 8 `"0x..."` hex strings.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function hexRowsToBigIntMSB(rows) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseValidatedByte(rows[r], "0x") << BigInt((7 - r) * 8);
  }
  return board;
}

/**
 * Converts an 8x8 2D matrix of `0`/`1` bits into a 64-bit BigInt in LSB-first row/column order.
 *
 * @param {Array<Array<0|1>>} matrix - 8x8 bit matrix.
 * @returns {bigint} Packed 64-bit bitboard.
 * @throws {RangeError} If any cell is not `0` or `1`.
 */
function matrixToBigInt(matrix) {
  validateMatrix(matrix);
  let board = 0n;

  for (let r = 0; r < 8; r++) {
    let byte = 0n;
    const row = matrix[r];
    for (let c = 0; c < 8; c++) {
      const bit = row[c];
      if (bit !== 0 && bit !== 1) {
        throw new RangeError(`Invalid bit at [${r}][${c}]: expected 0 or 1, received ${bit}`);
      }
      if (bit === 1) {
        byte |= 1n << BigInt(c);
      }
    }
    board |= byte << BigInt(r * 8);
  }

  return board;
}

/**
 * Converts an 8x8 2D matrix of `0`/`1` bits into a 64-bit BigInt in MSB-first row/column order.
 *
 * @param {Array<Array<0|1>>} matrix - 8x8 bit matrix.
 * @returns {bigint} Packed 64-bit bitboard.
 * @throws {RangeError} If any cell is not `0` or `1`.
 */
function matrixToBigIntMSB(matrix) {
  validateMatrix(matrix);
  let board = 0n;

  for (let r = 0; r < 8; r++) {
    let byte = 0n;
    const row = matrix[r];
    for (let c = 0; c < 8; c++) {
      const bit = row[c];
      if (bit !== 0 && bit !== 1) {
        throw new RangeError(`Invalid bit at [${r}][${c}]: expected 0 or 1, received ${bit}`);
      }
      if (bit === 1) {
        byte |= 1n << BigInt(7 - c);
      }
    }
    board |= byte << BigInt((7 - r) * 8);
  }

  return board;
}

/**
 * Converts an 8x8 2D matrix of booleans into a 64-bit BigInt in LSB-first row/column order.
 *
 * @param {boolean[][]} matrix - 8x8 boolean matrix.
 * @returns {bigint} Packed 64-bit bitboard.
 * @throws {TypeError} If any cell is not a boolean.
 */
function booleanMatrixToBigInt(matrix) {
  validateMatrix(matrix);
  let board = 0n;

  for (let r = 0; r < 8; r++) {
    let byte = 0n;
    const row = matrix[r];
    for (let c = 0; c < 8; c++) {
      const val = row[c];
      if (typeof val !== "boolean") {
        throw new TypeError(`Invalid boolean at [${r}][${c}]: expected true or false, received ${typeof val}`);
      }
      if (val) {
        byte |= 1n << BigInt(c);
      }
    }
    board |= byte << BigInt(r * 8);
  }

  return board;
}

/**
 * Converts an 8x8 2D matrix of booleans into a 64-bit BigInt in MSB-first row/column order.
 *
 * @param {boolean[][]} matrix - 8x8 boolean matrix.
 * @returns {bigint} Packed 64-bit bitboard.
 * @throws {TypeError} If any cell is not a boolean.
 */
function booleanMatrixToBigIntMSB(matrix) {
  validateMatrix(matrix);
  let board = 0n;

  for (let r = 0; r < 8; r++) {
    let byte = 0n;
    const row = matrix[r];
    for (let c = 0; c < 8; c++) {
      const val = row[c];
      if (typeof val !== "boolean") {
        throw new TypeError(`Invalid boolean at [${r}][${c}]: expected true or false, received ${typeof val}`);
      }
      if (val) {
        byte |= 1n << BigInt(7 - c);
      }
    }
    board |= byte << BigInt((7 - r) * 8);
  }

  return board;
}

/**
 * Parses a single flexible row (byte number, numeric string, 8-bit array, or 8-boolean array) into an 8-bit BigInt.
 *
 * @private
 * @param {number|string|Array<0|1|boolean>} row - Single row representation.
 * @param {number} rowIndex - Row index `[0..7]` for error reporting.
 * @param {boolean} isMSB - True for MSB-first bit ordering within array rows.
 * @param {boolean} [lenient=false] - When true, slices array rows longer than 8 elements to their first 8 elements.
 * @returns {bigint} Parsed 8-bit unsigned BigInt `[0n..255n]`.
 */
function parseFlexibleRowByte(row, rowIndex, isMSB, lenient = false) {
  if (Array.isArray(row)) {
    if (lenient ? row.length < 8 : row.length !== 8) {
      throw new RangeError(`Expected row ${rowIndex} to have length 8, received ${row.length}`);
    }
    let byte = 0n;
    for (let c = 0; c < 8; c++) {
      const cell = row[c];
      let bit;
      if (cell === 0 || cell === 1) {
        bit = cell === 1;
      } else if (typeof cell === "boolean") {
        bit = cell;
      } else {
        throw new TypeError(`Invalid cell at [${rowIndex}][${c}]: expected 0, 1, or boolean, received ${cell}`);
      }
      if (bit) {
        byte |= 1n << BigInt(isMSB ? 7 - c : c);
      }
    }
    return byte;
  }

  return parseValidatedByte(row);
}

/**
 * Converts an 8-element array of heterogeneous row formats (byte numbers, hex/binary/decimal strings,
 * or 8-element bit/boolean arrays) into a 64-bit BigInt in LSB-first row order.
 *
 * @param {Array<number|string|Array<0|1|boolean>>} rows - Array of 8 flexible row values.
 * @param {{ lenient?: boolean }} [options={}] - Parsing options.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function mixedRowsToBigInt(rows, { lenient = false } = {}) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseFlexibleRowByte(rows[r], r, false, lenient) << BigInt(r * 8);
  }
  return board;
}

/**
 * Converts an 8-element array of heterogeneous row formats (byte numbers, hex/binary/decimal strings,
 * or 8-element bit/boolean arrays) into a 64-bit BigInt in MSB-first row order.
 *
 * @param {Array<number|string|Array<0|1|boolean>>} rows - Array of 8 flexible row values.
 * @param {{ lenient?: boolean }} [options={}] - Parsing options.
 * @returns {bigint} Packed 64-bit bitboard.
 */
function mixedRowsToBigIntMSB(rows, { lenient = false } = {}) {
  validateRowsArray(rows);
  let board = 0n;
  for (let r = 0; r < 8; r++) {
    board |= parseFlexibleRowByte(rows[r], r, true, lenient) << BigInt((7 - r) * 8);
  }
  return board;
}

// ============================================================================
// SERIALIZERS (BigInt -> Rows / Matrix)
// ============================================================================

/**
 * Serializes a 64-bit BigInt bitboard into an array of 8 byte integers `[0..255]` in LSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {number[]} Array of 8 integers `[0..255]`.
 */
function bigIntToNumberRows(board) {
  validateBoardBigInt(board);
  const rows = new Array(8);
  for (let r = 0; r < 8; r++) {
    rows[r] = extractByte(board, r, false);
  }
  return rows;
}

/**
 * Serializes a 64-bit BigInt bitboard into an array of 8 byte integers `[0..255]` in MSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {number[]} Array of 8 integers `[0..255]`.
 */
function bigIntToNumberRowsMSB(board) {
  validateBoardBigInt(board);
  const rows = new Array(8);
  for (let r = 0; r < 8; r++) {
    rows[r] = extractByte(board, r, true);
  }
  return rows;
}

/**
 * Serializes a 64-bit BigInt bitboard into 8 `"0bXXXXXXXX"` binary strings in LSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {string[]} Array of 8 binary row strings.
 */
function bigIntToBinaryRows(board) {
  validateBoardBigInt(board);
  const rows = new Array(8);
  for (let r = 0; r < 8; r++) {
    const byte = extractByte(board, r, false);
    rows[r] = "0b" + byte.toString(2).padStart(8, "0");
  }
  return rows;
}

/**
 * Serializes a 64-bit BigInt bitboard into 8 `"0bXXXXXXXX"` binary strings in MSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {string[]} Array of 8 binary row strings.
 */
function bigIntToBinaryRowsMSB(board) {
  validateBoardBigInt(board);
  const rows = new Array(8);
  for (let r = 0; r < 8; r++) {
    const byte = extractByte(board, r, true);
    rows[r] = "0b" + byte.toString(2).padStart(8, "0");
  }
  return rows;
}

/**
 * Serializes a 64-bit BigInt bitboard into 8 `"0xXX"` hexadecimal strings in LSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @param {boolean} [uppercase=true] - Formats hex digits in uppercase when true.
 * @returns {string[]} Array of 8 hexadecimal row strings.
 */
function bigIntToHexRows(board, uppercase = true) {
  validateBoardBigInt(board);
  const rows = new Array(8);
  for (let r = 0; r < 8; r++) {
    const byte = extractByte(board, r, false);
    const hex = byte.toString(16).padStart(2, "0");
    rows[r] = "0x" + (uppercase ? hex.toUpperCase() : hex);
  }
  return rows;
}

/**
 * Serializes a 64-bit BigInt bitboard into 8 `"0xXX"` hexadecimal strings in MSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @param {boolean} [uppercase=true] - Formats hex digits in uppercase when true.
 * @returns {string[]} Array of 8 hexadecimal row strings.
 */
function bigIntToHexRowsMSB(board, uppercase = true) {
  validateBoardBigInt(board);
  const rows = new Array(8);
  for (let r = 0; r < 8; r++) {
    const byte = extractByte(board, r, true);
    const hex = byte.toString(16).padStart(2, "0");
    rows[r] = "0x" + (uppercase ? hex.toUpperCase() : hex);
  }
  return rows;
}

/**
 * Serializes a 64-bit BigInt bitboard into an 8x8 2D array of `0`/`1` bits in LSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {Array<Array<0|1>>} 8x8 2D bit matrix.
 */
function bigIntToMatrix(board) {
  validateBoardBigInt(board);
  const matrix = new Array(8);

  for (let r = 0; r < 8; r++) {
    const row = new Array(8);
    const byte = Number((board >> BigInt(r * 8)) & 0xFFn);
    for (let c = 0; c < 8; c++) {
      row[c] = (byte >> c) & 1;
    }
    matrix[r] = row;
  }

  return matrix;
}

/**
 * Serializes a 64-bit BigInt bitboard into an 8x8 2D array of `0`/`1` bits in MSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {Array<Array<0|1>>} 8x8 2D bit matrix.
 */
function bigIntToMatrixMSB(board) {
  validateBoardBigInt(board);
  const matrix = new Array(8);

  for (let r = 0; r < 8; r++) {
    const row = new Array(8);
    const byte = Number((board >> BigInt((7 - r) * 8)) & 0xFFn);
    for (let c = 0; c < 8; c++) {
      row[c] = (byte >> (7 - c)) & 1;
    }
    matrix[r] = row;
  }

  return matrix;
}

/**
 * Serializes a 64-bit BigInt bitboard into an 8x8 2D array of booleans in LSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {boolean[][]} 8x8 2D boolean matrix.
 */
function bigIntToBooleanMatrix(board) {
  validateBoardBigInt(board);
  const matrix = new Array(8);

  for (let r = 0; r < 8; r++) {
    const row = new Array(8);
    const byte = Number((board >> BigInt(r * 8)) & 0xFFn);
    for (let c = 0; c < 8; c++) {
      row[c] = ((byte >> c) & 1) === 1;
    }
    matrix[r] = row;
  }

  return matrix;
}

/**
 * Serializes a 64-bit BigInt bitboard into an 8x8 2D array of booleans in MSB-first order.
 *
 * @param {bigint} board - Source 64-bit bitboard.
 * @returns {boolean[][]} 8x8 2D boolean matrix.
 */
function bigIntToBooleanMatrixMSB(board) {
  validateBoardBigInt(board);
  const matrix = new Array(8);

  for (let r = 0; r < 8; r++) {
    const row = new Array(8);
    const byte = Number((board >> BigInt((7 - r) * 8)) & 0xFFn);
    for (let c = 0; c < 8; c++) {
      row[c] = ((byte >> (7 - c)) & 1) === 1;
    }
    matrix[r] = row;
  }

  return matrix;
}

/**
 * Encodes an unsigned 64-bit BigInt into an 8-byte big-endian (MSB-first) byte array.
 *
 * @param {bigint} num - Source 64-bit BigInt.
 * @returns {number[]} 8-element big-endian byte array.
 */
function bigInt64ToByteArrayMSB(num) {
  validateBoardBigInt(num);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(num);
  return [...buf];
}

/**
 * Encodes an unsigned 64-bit BigInt into an 8-byte little-endian (LSB-first) byte array.
 *
 * @param {bigint} num - Source 64-bit BigInt.
 * @returns {number[]} 8-element little-endian byte array.
 */
function bigInt64ToByteArrayLSB(num) {
  validateBoardBigInt(num);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(num);
  return [...buf];
}

// ============================================================================
// JSON SERIALIZATION & AUTO-DETECTING DESERIALIZATION
// ============================================================================

const HEX_64_REGEX = /^0x[0-9a-fA-F]{16}n?$/;
const HEX_BYTE_REGEX = /^0x[0-9a-fA-F]{1,2}$/;
const BIN_BYTE_REGEX = /^0b[01]{1,8}$/;
const DEC_BYTE_REGEX = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

/**
 * Checks whether a value is an unsigned 8-bit integer `[0..255]`.
 *
 * @private
 * @param {*} item - Value to test.
 * @returns {boolean} True if `item` is an integer in `[0..255]`.
 */
function isByteNumber(item) {
  return typeof item === "number" && Number.isInteger(item) && item >= 0 && item <= 255;
}

/**
 * Checks whether a value is an 8x8 (or >=8x8 when `lenient`) 2D matrix of `0`/`1` bits.
 *
 * @private
 * @param {*} value - Value to test.
 * @param {boolean} [lenient=false] - Allows matrices larger than 8x8 when true.
 * @returns {boolean}
 */
function isBitMatrix(value, lenient = false) {
  return (
    Array.isArray(value) &&
    (lenient ? value.length >= 8 : value.length === 8) &&
    value.slice(0, 8).every(
      row =>
        Array.isArray(row) &&
        (lenient ? row.length >= 8 : row.length === 8) &&
        row.slice(0, 8).every(cell => cell === 0 || cell === 1)
    )
  );
}

/**
 * Checks whether a value is an 8x8 (or >=8x8 when `lenient`) 2D matrix of booleans.
 *
 * @private
 * @param {*} value - Value to test.
 * @param {boolean} [lenient=false] - Allows matrices larger than 8x8 when true.
 * @returns {boolean}
 */
function isBooleanMatrix(value, lenient = false) {
  return (
    Array.isArray(value) &&
    (lenient ? value.length >= 8 : value.length === 8) &&
    value.slice(0, 8).every(
      row =>
        Array.isArray(row) &&
        (lenient ? row.length >= 8 : row.length === 8) &&
        row.slice(0, 8).every(cell => typeof cell === "boolean")
    )
  );
}

/**
 * Checks whether a single row entry matches any supported flexible row representation.
 *
 * @private
 * @param {*} row - Row value to test.
 * @param {boolean} [lenient=false] - Allows array rows longer than 8 elements when true.
 * @returns {boolean}
 */
function isFlexibleRow(row, lenient = false) {
  if (isByteNumber(row)) return true;
  if (
    typeof row === "string" &&
    (HEX_BYTE_REGEX.test(row) || BIN_BYTE_REGEX.test(row) || DEC_BYTE_REGEX.test(row))
  ) {
    return true;
  }
  if (
    Array.isArray(row) &&
    (lenient ? row.length >= 8 : row.length === 8) &&
    row.slice(0, 8).every(cell => cell === 0 || cell === 1 || typeof cell === "boolean")
  ) {
    return true;
  }
  return false;
}

/**
 * Crops a matrix larger than 8x8 down to its top-left 8x8 region.
 *
 * @private
 * @param {Array<Array<*>>} matrix - Source 2D matrix (>= 8x8).
 * @returns {Array<Array<*>>} Cropped 8x8 matrix.
 */
function normalizeMatrix8x8(matrix) {
  return matrix.slice(0, 8).map(row => row.slice(0, 8));
}

/**
 * Checks whether an array appears to be a malformed bitboard (e.g., truncated/oversized
 * hex/binary row array, wrong row count on an 8-column matrix, or an 8-number row array
 * with out-of-bounds/non-integer values) while ignoring ordinary metadata arrays.
 *
 * @private
 * @param {Array} arr - Array node encountered during JSON parsing.
 * @throws {RangeError} If `arr` resembles a malformed bitboard structure.
 */
function assertNotMalformedBoard(arr) {
  if (arr.length === 0) return;

  // 1. Array of "0xXX" or "0bXXXXXXXX" byte strings (already known not to be a valid 8-row board)
  const isBitboardStringArray = arr.every(
    el => typeof el === "string" && (HEX_BYTE_REGEX.test(el) || BIN_BYTE_REGEX.test(el))
  );
  if (isBitboardStringArray) {
    throw new RangeError(`Malformed bitboard array: expected 8 byte strings, received length ${arr.length}`);
  }

  // 2. 2D matrix where rows are 8-element bit/boolean arrays (already known not to have 8 rows)
  const is8ColMatrix = arr.every(
    row =>
      Array.isArray(row) &&
      row.length === 8 &&
      row.every(cell => cell === 0 || cell === 1 || typeof cell === "boolean")
  );
  if (is8ColMatrix) {
    throw new RangeError(`Malformed bitboard matrix: expected 8 rows, received ${arr.length}`);
  }

  // 3. 8-element matrix where at least one row has wrong column count (!== 8)
  if (arr.length === 8 && arr.every(row => Array.isArray(row))) {
    const badRow = arr.findIndex(row => row.length !== 8);
    if (badRow !== -1) {
      throw new RangeError(
        `Malformed bitboard matrix: expected row ${badRow} to have length 8, received ${arr[badRow].length}`
      );
    }
  }

  // 4. 8-element array of numbers where at least one is out of [0..255] or non-integer
  if (arr.length === 8 && arr.every(el => typeof el === "number")) {
    const invalidNum = arr.find(n => !isByteNumber(n));
    if (invalidNum !== undefined) {
      throw new RangeError(`Malformed bitboard numberRows: value ${invalidNum} is outside [0..255] or not an integer`);
    }
  }
}

/**
 * Inspects a parsed JS/JSON value (or raw JSON string) and determines its bitboard format:
 * 1. `"hex64"`: Single 16-hex-digit string with `"0x"` prefix and optional trailing `"n"` -> `BigInt`
 * 2. `"hexRows"`: Array of 8 `"0xXX"` hex strings -> `BigInt`
 * 3. `"binaryRows"`: Array of 8 `"0b..."` binary strings -> `BigInt`
 * 4. `"numberRows"`: Array of 8 byte integers `[0..255]` -> `BigInt`
 * 5. `"matrix"`: 8x8 2D array of `0`/`1` bits -> `BigInt`
 * 6. `"booleanMatrix"`: 8x8 2D array of `true`/`false` booleans -> `BigInt`
 * 7. `"mixedRows"`: 8-element array combining any supported row types -> `BigInt`
 *
 * @param {string|Array} input - Raw JSON string, 16-digit hex string, 8-row array, or 8x8 matrix.
 * @param {DetectOptions} [options={}] - Byte/bit order (`msb`) and cropping (`lenient`) options.
 * @returns {DetectedBitboard} Detected format identifier and parsed 64-bit BigInt bitboard.
 * @throws {TypeError|RangeError} If the input format is unrecognized or out of bounds.
 */
function detectAndParseBitboard(input, { msb = true, lenient = false } = {}) {
  let value = input;

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed.startsWith("[") || trimmed.startsWith('"')) {
      value = JSON.parse(trimmed);
    }
  }

  // Case 1: Single BigInt encoded as "0x" + 16 hex digits (with optional trailing "n")
  if (typeof value === "string") {
    if (HEX_64_REGEX.test(value)) {
      const normalized = value.endsWith("n") ? value.slice(0, -1) : value;
      const board = BigInt(normalized);
      validateBoardBigInt(board);
      return { format: "hex64", board };
    }
    throw new TypeError(`Unrecognized bitboard string format: "${value}"`);
  }

  if (Array.isArray(value)) {
    if (!lenient) {
      validateRowsArray(value);
    }

    // Case 2: Uniform 8x8 (or >=8x8 when lenient) 2D array of 0/1 bits
    if (isBitMatrix(value, lenient)) {
      const clean = lenient ? normalizeMatrix8x8(value) : value;
      const board = msb ? matrixToBigIntMSB(clean) : matrixToBigInt(clean);
      return { format: "matrix", board };
    }

    // Case 3: Uniform 8x8 (or >=8x8 when lenient) 2D array of true/false booleans
    if (isBooleanMatrix(value, lenient)) {
      const clean = lenient ? normalizeMatrix8x8(value) : value;
      const board = msb ? booleanMatrixToBigIntMSB(clean) : booleanMatrixToBigInt(clean);
      return { format: "booleanMatrix", board };
    }

    validateRowsArray(value);

    // Case 4: Array of 8 "0xXX" hex strings
    if (value.every(item => typeof item === "string" && HEX_BYTE_REGEX.test(item))) {
      const board = msb ? hexRowsToBigIntMSB(value) : hexRowsToBigInt(value);
      return { format: "hexRows", board };
    }

    // Case 5: Array of 8 "0bXXXXXXXX" binary strings
    if (value.every(item => typeof item === "string" && BIN_BYTE_REGEX.test(item))) {
      const board = msb ? binaryRowsToBigIntMSB(value) : binaryRowsToBigInt(value);
      return { format: "binaryRows", board };
    }

    // Case 6: Array of 8 decimal/hex byte integers [0..255]
    if (value.every(isByteNumber)) {
      const board = msb ? rowsToBigIntMSB(value) : rowsToBigInt(value);
      return { format: "numberRows", board };
    }

    // Case 7: Mixed rows (e.g., [0x08, 0b00001000, '0x04', '4', [0,0,0,0,0,1,0,0], ...])
    if (value.every(row => isFlexibleRow(row, lenient))) {
      const board = msb
        ? mixedRowsToBigIntMSB(value, { lenient })
        : mixedRowsToBigInt(value, { lenient });
      return { format: "mixedRows", board };
    }

    throw new TypeError(
      `Unsupported array format: expected 8 valid bitboard rows (hex strings, binary strings, byte integers [0..255], or 8-bit/boolean arrays)`
    );
  }

  throw new TypeError(`Unsupported bitboard JSON value of type ${typeof value}`);
}

/**
 * Serializes any object or data structure containing `BigInt` bitboards to JSON,
 * encoding each `BigInt` as a 16-character `"0x"`-prefixed hexadecimal string.
 *
 * @param {*} data - Value or object graph containing BigInt bitboards.
 * @param {number|string} [space=2] - Indentation spacing passed to `JSON.stringify`.
 * @returns {string} Serialized JSON string.
 */
function stringifyBitboardJSON(data, space = 2) {
  return JSON.stringify(
    data,
    (_, value) => {
      if (typeof value === "bigint") {
        validateBoardBigInt(value);
        return "0x" + value.toString(16).padStart(16, "0");
      }
      return value;
    },
    space
  );
}

/**
 * Parses a JSON string and automatically converts any supported bitboard representation
 * (`"hex64"`, `"hexRows"`, `"binaryRows"`, `"numberRows"`, `"matrix"`, `"booleanMatrix"`, or `"mixedRows"`)
 * into `BigInt` bitboards.
 *
 * @param {string} jsonString - JSON string to parse.
 * @param {ParseJSONOptions} [options={}] - Byte ordering (`msb`), strict array enforcement (`strict`), and cropping (`lenient`) options.
 * @returns {*} Parsed JavaScript value with embedded bitboards revived as `BigInt`s.
 */
function parseBitboardJSON(jsonString, { msb = true, strict = false, lenient = false } = {}) {
  const raw = JSON.parse(jsonString);

  function reviveTopDown(node) {
    if (typeof node === "string" && HEX_64_REGEX.test(node)) {
      return detectAndParseBitboard(node, { msb, lenient }).board;
    }

    if (Array.isArray(node)) {
      if (strict) {
        return detectAndParseBitboard(node, { msb, lenient }).board;
      }

      const isSupportedBoard =
        isBitMatrix(node, lenient) ||
        isBooleanMatrix(node, lenient) ||
        (node.length === 8 && node.every(row => isFlexibleRow(row, lenient)));

      if (isSupportedBoard) {
        return detectAndParseBitboard(node, { msb, lenient }).board;
      }

      if (!lenient) {
        assertNotMalformedBoard(node);
      }
      return node.map(reviveTopDown);
    }

    if (node !== null && typeof node === "object") {
      const result = {};
      for (const [k, v] of Object.entries(node)) {
        result[k] = reviveTopDown(v);
      }
      return result;
    }

    return node;
  }

  return reviveTopDown(raw);
}

module.exports = {
  // BigInt Transformations
  transposeBigInt,
  flipHorizontalBigInt,
  flipVerticalBigInt,
  flipBothBigInt,
  rotate90ClockwiseBigInt,
  rotate90CounterClockwiseBigInt,
  rotate180BigInt,

  // Immutable 2D Matrix Transformations
  flipHorizontalMatrix,
  flipVerticalMatrix,
  flipBothMatrix,
  rotate90ClockwiseMatrix,
  rotate90CounterClockwiseMatrix,
  rotate180Matrix,

  // Deserializers (-> BigInt)
  rowsToBigInt,
  rowsToBigIntMSB,
  binaryRowsToBigInt,
  binaryRowsToBigIntMSB,
  hexRowsToBigInt,
  hexRowsToBigIntMSB,
  matrixToBigInt,
  matrixToBigIntMSB,
  booleanMatrixToBigInt,
  booleanMatrixToBigIntMSB,
  mixedRowsToBigInt,
  mixedRowsToBigIntMSB,

  // Serializers (BigInt ->)
  bigIntToNumberRows,
  bigIntToNumberRowsMSB,
  bigIntToBinaryRows,
  bigIntToBinaryRowsMSB,
  bigIntToHexRows,
  bigIntToHexRowsMSB,
  bigIntToMatrix,
  bigIntToMatrixMSB,
  bigIntToBooleanMatrix,
  bigIntToBooleanMatrixMSB,
  bigInt64ToByteArrayMSB,
  bigInt64ToByteArrayLSB,

  // JSON Persistence & Auto-Detection
  detectAndParseBitboard,
  stringifyBitboardJSON,
  parseBitboardJSON
};
