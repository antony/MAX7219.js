'use strict'
const Util = require('util')
const fs = require('fs')
const os = require('os')
const Max7219 = require('../..')
const transformations = Max7219.transformations

const arrayToHex = (array) => array.map((e) => '0x' + e.toString(16).toUpperCase().padStart(2, '0')).join(', ')
const arrayToBinary = (array) => array.map((e) => '0b' + e.toString(2).toUpperCase().padStart(8, '0')).join(', ')
const glyphAsHexConst = (variableName, matrix, commented = false) => Util.format('%sconst %s = [%s]', commented ? '// ' : '', variableName, arrayToHex(matrix))
const glyphAsBinaryConst = (variableName, matrix, commented = false) => Util.format('%sconst %s = [%s]', commented ? '// ' : '', variableName, arrayToBinary(matrix))
const glyphAsObjectField = (variableName, matrix, renderBinary = false, isLastField = true) => Util.format('  \'%s\': [%s]%s', variableName, renderBinary ? arrayToBinary(matrix) : arrayToHex(matrix), !isLastField ? ',' : '')

function logGlyphComment(variableName, matrix) {
  console.log(matrix)
  console.log('// ======================')
  console.log('//')
  console.log('// %s', variableName)
  console.log('//')
  // Support copy/paste from the matrix generation page where matrices are 2 dimensional arrays of bits.
  matrix = transformations.encodeMatrixReduceBitsIfNecessary(matrix)
  console.log(matrix)
  const transformed = transformations.rotate(matrix, 0)
  const output = transformed.map(e => e.toString(2).padStart(8, '0').replaceAll('0', '\xB7').replaceAll('1', '*'))
  console.log('// |--------|')
  //const output = transformed.map (e => e.toString(2).padStart(8, '0').replaceAll('0', ' ').replaceAll('1', '*'))
  output.forEach(e => console.log('// |%s|', e))
  console.log('// |--------|')
  console.log('// ======================')
  console.log(Util.format('%s', glyphAsBinaryConst(variableName, matrix, true, '')))
  console.log(Util.format('%s', glyphAsHexConst(variableName, matrix, true), ''))
  console.log('')
}


function logGlyphDocumentation(docSource) {
  for (const [characterName, matrix] of Object.entries(docSource)) {
    logGlyphComment(characterName, matrix)
  }
}


function writeGlyphDocumentationEntry(writeStream, variableName, matrix) {
  const EOL = os.EOL
  writeStream.write('// ======================' + EOL)
  writeStream.write(Util.format('// %s%s', variableName, EOL))
  writeStream.write(Util.format('//%s', EOL))
  writeStream.write('// |--------|' + EOL)
  // Support copy/paste from the matrix generation page where matrices are 2 dimensional arrays of bits.
  matrix = transformations.encodeMatrixReduceBitsIfNecessary(matrix)
  const transformed = transformations.rotate(matrix, 0)
  const output = transformed.map(e => e.toString(2).padStart(8, '0').replaceAll('0', '\xB7').replaceAll('1', '*'))
  //const output = transformed.map (e => e.toString(2).padStart(8, '0').replaceAll('0', ' ').replaceAll('1', '*'))
  output.forEach(e => writeStream.write(Util.format('// |%s|%s', e, EOL)))
  writeStream.write('// |--------|' + EOL)
  writeStream.write('// ======================' + EOL)
  writeStream.write(Util.format('%s%s', glyphAsBinaryConst(variableName, matrix, true), EOL))
  writeStream.write(Util.format('%s%s', glyphAsHexConst(variableName, matrix, true), EOL))
  writeStream.write(EOL)
}

function writeGlyphDocumentation(docSource) {
  const ws = fs.createWriteStream('docGlyphs.txt')
  for (const [glyphName, matrix] of Object.entries(docSource)) {
    writeGlyphDocumentationEntry(ws, glyphName, matrix)
  }
}

// Helper method to write JS object declaration for creating glphy fonts.`
function writeGlyphObject(docSource) {
  const ws = fs.createWriteStream('jsGlyphs.txt')
  const EOL = os.EOL
  const objectName = 'glyphs'
  ws.write(Util.format('const %s = {%s', objectName, EOL))
  const entries = Object.entries(docSource)
  const entriesCount = entries.length
  const lastFieldIndex = entries.length - 1
  for (let i = 0; i < entriesCount; i++) {
    const [glyphName, matrix] = entries[i]
    // Support copy/paste from the matrix generation page where matrices are 2 dimensional arrays of bits.
    const encoded = transformations.encodeMatrixReduceBitsIfNecessary(matrix)
    ws.write(Util.format('%s%s', glyphAsObjectField(glyphName, encoded, false, i == lastFieldIndex), EOL))
  }
  ws.write(Util.format('}%s', EOL))
}


//==============================================================
// These glphys are generated with 90 degree rotation
// which is the default rotation for a font.
//==============================================================
// Temp Units with degree symbol
// Narrow Temp Units with degree symbol
//const letCnd =  [0x03, 0x03, 0x00, 0x1F, 0x11, 0x11, 0x00, 0x00]
//const letFnd =  [0x03, 0x03, 0x00, 0x1F, 0x05, 0x01, 0x00, 0x00]
//const letCnd =  [0x01, 0x00, 0x1F, 0x11, 0x11, 0x11, 0x00, 0x00]
//const letCnd =  [0x01, 0x00, 0x0E, 0x11, 0x11, 0x11, 0x00, 0x00]
//const letCnd =  [0x01, 0x00, 0x0E, 0x11, 0x11, 0x0A, 0x00, 0x00]
//Square corners const letCnd =  [0x01, 0x00, 0x1F, 0x11, 0x11, 0x11, 0x00, 0x00]
//const letter_C_With_Degree =   [0x03, 0x03, 0x00, 0x3E, 0x41, 0x41, 0x41, 0x22]
//const letter_F_With_Degree =   [0x03, 0x03, 0x00, 0x7F, 0x09, 0x09, 0x01, 0x01]
//const letter_C_With_Degree =   [0x01, 0x00, 0x3E, 0x41, 0x41, 0x41, 0x22, 0x00]

//const one =     [0x00, 0x42, 0x41, 0x7F, 0x40, 0x40, 0x00, 0x00]
//const four =    [0x00, 0x0F, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x00]
//- web const four =    [0x00, 0x18, 0x14, 0x12, 0x7F, 0x10, 0x00, 0x00]
//- web const four =    [0x00, 0x08, 0x0C, 0x0A, 0x7F, 0x08, 0x00, 0x00]
//const six  =    [0x00, 0x3E, 0x49, 0x49, 0x49, 0x32, 0x00, 0x00]
//const seven =   [0x00, 0x03, 0x01, 0x01, 0x01, 0x7F, 0x00, 0x00]
// modified web - move tail 1 pixel down and right
//const seven =   [0x00, 0x01, 0x01, 0x71, 0x09, 0x07, 0x00, 0x00]
//const seven =   [0x00, 0x01, 0x61, 0x11, 0x09, 0x07, 0x00, 0x00]
//const nine =    [0x00, 0x26, 0x49, 0x49, 0x49, 0x3E, 0x00, 0x00]

const colon_narrow = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x14]
const colon_wide = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x22]

const space = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]
const decimal = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x40]
const am = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x02]
const pm = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x20]

// Temp Units
const letter_C = [0x00, 0x3E, 0x41, 0x41, 0x41, 0x22, 0x00, 0x00]
const letter_F = [0x00, 0x7F, 0x09, 0x09, 0x01, 0x01, 0x00, 0x00]
const letter_C_With_Degree = [0x01, 0x00, 0x3E, 0x41, 0x41, 0x41, 0x22, 0x00]
const letter_F_With_Degree = [0x01, 0x00, 0x7F, 0x09, 0x09, 0x01, 0x01, 0x00]
// Narrow Temp Units
const letter_C_narrow = [0x00, 0x1F, 0x11, 0x11, 0x00, 0x00, 0x00, 0x00]
const letter_F_narrow = [0x00, 0x1F, 0x05, 0x01, 0x00, 0x00, 0x00, 0x00]

const letCnd = [0x01, 0x00, 0x0E, 0x11, 0x11, 0x0A, 0x00, 0x00]
const letFnd = [0x01, 0x00, 0x1F, 0x05, 0x01, 0x00, 0x00, 0x00]
//const letCnd = [0x01, 0x00, 0x0E, 0x11, 0x11, 0x11, 0x00, 0x00]
//const letFnd = [0x01, 0x00, 0x1F, 0x05, 0x05, 0x01, 0x00, 0x00]


const divide = [0x00, 0x08, 0x08, 0x2A, 0x08, 0x08, 0x00, 0x00]
const multiply = [0x00, 0x22, 0x14, 0x08, 0x14, 0x22, 0x00, 0x00]
const equal = [0x00, 0x14, 0x14, 0x14, 0x14, 0x14, 0x00, 0x00]
const plus = [0x00, 0x08, 0x08, 0x3E, 0x08, 0x08, 0x00, 0x00]
const minus = [0x00, 0x08, 0x08, 0x08, 0x08, 0x08, 0x00, 0x00]
const zero = [0x00, 0x3E, 0x41, 0x41, 0x41, 0x3E, 0x00, 0x00]
const zero_slash = [0x00, 0x3E, 0x51, 0x49, 0x45, 0x3E, 0x00, 0x00]
const one = [0x00, 0x44, 0x42, 0x7F, 0x40, 0x40, 0x00, 0x00]
const two = [0x00, 0x72, 0x49, 0x49, 0x49, 0x46, 0x00, 0x00]
const three = [0x00, 0x22, 0x41, 0x49, 0x49, 0x36, 0x00, 0x00]
const four = [0x00, 0x07, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x00]
const five = [0x00, 0x27, 0x49, 0x49, 0x49, 0x31, 0x00, 0x00]
const six = [0x00, 0x3E, 0x49, 0x49, 0x49, 0x30, 0x00, 0x00]
// value from 5x7 web font
const seven = [0x00, 0x01, 0x71, 0x09, 0x05, 0x03, 0x00, 0x00]
const eight = [0x00, 0x36, 0x49, 0x49, 0x49, 0x36, 0x00, 0x00]
const nine = [0x00, 0x06, 0x49, 0x49, 0x49, 0x3E, 0x00, 0x00]

// 7 segment glyphs
const letter_C_7Segment = [0x00, 0x7F, 0x41, 0x41, 0x41, 0x41, 0x00, 0x00]
const letter_F_7Segment = [0x00, 0x7F, 0x09, 0x09, 0x09, 0x09, 0x00, 0x00]
const zero_7Segment = [0x00, 0x7F, 0x41, 0x41, 0x41, 0x7F, 0x00, 0x00]
const one_7Segment = [0x00, 0x00, 0x00, 0x00, 0x00, 0x7F, 0x00, 0x00]
const two_7Segment = [0x00, 0x79, 0x49, 0x49, 0x49, 0x4F, 0x00, 0x00]
const three_7Segment = [0x00, 0x49, 0x49, 0x49, 0x49, 0x7F, 0x00, 0x00]
const four_7Segment = [0x00, 0x0F, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x00]
const five_7Segment = [0x00, 0x4F, 0x49, 0x49, 0x49, 0x79, 0x00, 0x00]
const six_7Segment = [0x00, 0x7F, 0x49, 0x49, 0x49, 0x79, 0x00, 0x00]
const seven_7Segment = [0x00, 0x01, 0x01, 0x01, 0x01, 0x7F, 0x00, 0x00]
const eight_7Segment = [0x00, 0x7F, 0x49, 0x49, 0x49, 0x7F, 0x00, 0x00]
const nine_7Segment = [0x00, 0x4F, 0x49, 0x49, 0x49, 0x7F, 0x00, 0x00]

// We also support format from the matrix generate page.
// const nine_7Segment = [[0,0,0,0,0,0,0,0,],[0,1,0,0,1,1,1,1,],[0,1,0,0,1,0,0,1,],[0,1,0,0,1,0,0,1,],[0,1,0,0,1,0,0,1,],[0,1,1,1,1,1,1,1,],[0,0,0,0,0,0,0,0,],[0,0,0,0,0,0,0,0,]]

const glyphEntries = {
  'space': space,
  'colon_narrow': colon_narrow,
  'colon_wide': colon_wide,
  'decimal': decimal,
  'am': am,
  'pm': pm,

  'letter_C': letter_C,
  'letter_F': letter_F,
  'letter_C_With_Degree': letter_C_With_Degree,
  'letter_F_With_Degree': letter_F_With_Degree,
  'letter_C_narrow': letter_C_narrow,
  'letter_F_narrow': letter_F_narrow,
  'letCnd': letCnd,
  'letFnd': letFnd,

  'divide': divide,
  'multiply': multiply,
  'equal': equal,
  'plus': plus,
  'minus': minus,

  'zero': zero,
  'zero_slash': zero_slash,
  'one': one,
  'two': two,
  'three': three,
  'four': four,
  'five': five,
  'six': six,
  'seven': seven,
  'eight': eight,
  'nine': nine,
  // glpyhs for 7 segment font attempt
  'letter_C_7Segment': letter_C_7Segment,
  'letter_F_7Segment': letter_F_7Segment,

  'zero_7Segment': zero_7Segment,
  'one_7Segment': one_7Segment,
  'two_7Segment': two_7Segment,
  'three_7Segment': three_7Segment,
  'four_7Segment': four_7Segment,
  'five_7Segment': five_7Segment,
  'six_7Segment': six_7Segment,
  'seven_7Segment': seven_7Segment,
  'eight_7Segment': eight_7Segment,
  'nine_7Segment': nine_7Segment,
}

function main() {
  //logGlyphDocumentation(glyphEntries)
  writeGlyphDocumentation(glyphEntries)
  writeGlyphObject(glyphEntries)
}

main()