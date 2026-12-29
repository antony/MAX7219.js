'use strict'
const delay = ms => new Promise(r => setTimeout(r, ms))
const {Max7219, Transforms} = require('../..')
const controllerCount = 4

const glyphs = {
  'space': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  'colon_narrow': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x14],
  'colon_wide': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x22],
  'decimal': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x40],
  'am': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x02],
  'pm': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x20],
  'letter_C': [0x00, 0x3E, 0x41, 0x41, 0x41, 0x22, 0x00, 0x00],
  'letter_F': [0x00, 0x7F, 0x09, 0x09, 0x01, 0x01, 0x00, 0x00],
  'letter_C_With_Degree': [0x01, 0x00, 0x3E, 0x41, 0x41, 0x41, 0x22, 0x00],
  'letter_F_With_Degree': [0x01, 0x00, 0x7F, 0x09, 0x09, 0x01, 0x01, 0x00],
  'letter_C_narrow': [0x00, 0x1F, 0x11, 0x11, 0x00, 0x00, 0x00, 0x00],
  'letter_F_narrow': [0x00, 0x1F, 0x05, 0x01, 0x00, 0x00, 0x00, 0x00],
  'letCnd': [0x01, 0x00, 0x0E, 0x11, 0x11, 0x0A, 0x00, 0x00],
  'letFnd': [0x01, 0x00, 0x1F, 0x05, 0x01, 0x00, 0x00, 0x00],
  'divide': [0x00, 0x08, 0x08, 0x2A, 0x08, 0x08, 0x00, 0x00],
  'multiply': [0x00, 0x22, 0x14, 0x08, 0x14, 0x22, 0x00, 0x00],
  'equal': [0x00, 0x14, 0x14, 0x14, 0x14, 0x14, 0x00, 0x00],
  'plus': [0x00, 0x08, 0x08, 0x3E, 0x08, 0x08, 0x00, 0x00],
  'minus': [0x00, 0x08, 0x08, 0x08, 0x08, 0x08, 0x00, 0x00],
  'zero': [0x00, 0x3E, 0x41, 0x41, 0x41, 0x3E, 0x00, 0x00],
  'zero_slash': [0x00, 0x3E, 0x51, 0x49, 0x45, 0x3E, 0x00, 0x00],
  'one': [0x00, 0x44, 0x42, 0x7F, 0x40, 0x40, 0x00, 0x00],
  'two': [0x00, 0x72, 0x49, 0x49, 0x49, 0x46, 0x00, 0x00],
  'three': [0x00, 0x22, 0x41, 0x49, 0x49, 0x36, 0x00, 0x00],
  'four': [0x00, 0x07, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x00],
  'five': [0x00, 0x27, 0x49, 0x49, 0x49, 0x31, 0x00, 0x00],
  'six': [0x00, 0x3E, 0x49, 0x49, 0x49, 0x30, 0x00, 0x00],
  'seven': [0x00, 0x01, 0x71, 0x09, 0x05, 0x03, 0x00, 0x00],
  'eight': [0x00, 0x36, 0x49, 0x49, 0x49, 0x36, 0x00, 0x00],
  'nine': [0x00, 0x06, 0x49, 0x49, 0x49, 0x3E, 0x00, 0x00],
  'letter_C_7Segment': [0x00, 0x7F, 0x41, 0x41, 0x41, 0x41, 0x00, 0x00],
  'letter_F_7Segment': [0x00, 0x7F, 0x09, 0x09, 0x09, 0x09, 0x00, 0x00],
  'zero_7Segment': [0x00, 0x7F, 0x41, 0x41, 0x41, 0x7F, 0x00, 0x00],
  'one_7Segment': [0x00, 0x00, 0x00, 0x00, 0x00, 0x7F, 0x00, 0x00],
  'two_7Segment': [0x00, 0x79, 0x49, 0x49, 0x49, 0x4F, 0x00, 0x00],
  'three_7Segment': [0x00, 0x49, 0x49, 0x49, 0x49, 0x7F, 0x00, 0x00],
  'four_7Segment': [0x00, 0x0F, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x00],
  'five_7Segment': [0x00, 0x4F, 0x49, 0x49, 0x49, 0x79, 0x00, 0x00],
  'six_7Segment': [0x00, 0x7F, 0x49, 0x49, 0x49, 0x79, 0x00, 0x00],
  'seven_7Segment': [0x00, 0x01, 0x01, 0x01, 0x01, 0x7F, 0x00, 0x00],
  'eight_7Segment': [0x00, 0x7F, 0x49, 0x49, 0x49, 0x7F, 0x00, 0x00],
  'nine_7Segment': [0x00, 0x4F, 0x49, 0x49, 0x49, 0x7F, 0x00, 0x00]
}


const allCharactersOriginalFont = {
  '\x00': glyphs.space,
  ' ': glyphs.space,
  'y': glyphs.letter_F_With_Degree,
  'z': glyphs.letter_C_With_Degree,
  'c': glyphs.letCnd,
  'f': glyphs.letFnd,
  'C': glyphs.letter_C,
  'F': glyphs.letter_F,
  '-': glyphs.minus,
  '+': glyphs.plus,
  '/': glyphs.divide,
  '*': glyphs.multiply,
  '=': glyphs.equal,
  '0': glyphs.zero,
  '1': glyphs.one,
  '2': glyphs.two,
  '3': glyphs.three,
  '4': glyphs.four,
  '5': glyphs.five,
  '6': glyphs.six,
  '7': glyphs.seven,
  '8': glyphs.eight,
  '9': glyphs.nine,
  '.': glyphs.decimal, // support character followed by decimal for decimal display
  'a': glyphs.am, // support character followed by a for AM (12 hour time)
  'p': glyphs.pm, // support character followed by p for PM (12 hour time)
  ':': glyphs.colon_narrow // support character followed by : for time display
}

const allCharacters_7Segmentegment = {
  '\x00': glyphs.space,
  ' ': glyphs.space,
  'y': glyphs.letter_F_With_Degree,
  'z': glyphs.letter_C_With_Degree,
  //    'c'     :glyphs.letC_7Segmentegment,
  //    'f'     :glyphs.letter_F_7Segment,
  'c': glyphs.letCnd,
  'f': glyphs.letFnd,
  'C': glyphs.letter_C_7Segment,
  'F': glyphs.letter_F_7Segment,
  '-': glyphs.minus,
  '+': glyphs.plus,
  '/': glyphs.divide,
  '*': glyphs.multiply,
  '=': glyphs.equal,
  '0': glyphs.zero_7Segment,
  '1': glyphs.one_7Segment,
  '2': glyphs.two_7Segment,
  '3': glyphs.three_7Segment,
  '4': glyphs.four_7Segment,
  '5': glyphs.five_7Segment,
  '6': glyphs.six_7Segment,
  '7': glyphs.seven_7Segment,
  '8': glyphs.eight_7Segment,
  '9': glyphs.nine_7Segment,
  '.': glyphs.decimal, // support character followed by decimal for decimal display
  'a': glyphs.am, // support character followed by a for AM (12 hour time)
  'p': glyphs.pm, // support character followed by p for PM (12 hour time)
  ':': glyphs.colon_narrow // support character followed by : for time display
}

function buildCustomOledFont(allCharacters) {
  const font = {
    name: 'clock',
    monospace: true,
    width: 8,
    height: 8,
    fontData: [],
    lookup: []
  }
  // create lookup and fontData array. 
  for (let [key, matrix] of Object.entries(allCharacters)) {
    if (matrix.length != 8) new Error('Unsupported matrix. Length of array must be 8.')
    // Add the character matrix standalone.
    // Ensure that each element in the matrix is capped to 8 bits (0-255)
    matrix = matrix.map((e) => e & 0xFF)
    font.fontData.push(...matrix)
    font.lookup.push(key)
  }
  return font
}

async function displayTempFNoDecimal(display, controllerCount, durationMs) {
  // Example temperature display in F.
  if (controllerCount > 0) await display.letter(0, '1')
  if (controllerCount > 1) await display.letter(1, '8')
  if (controllerCount > 2) await display.letter(2, '7')
  if (controllerCount > 3) await display.letter(3, 'y')
  await delay(durationMs)
}

async function displayNegativeTempFNoDecimal(display, controllerCount, durationMs) {
  // Example temperature display in F.
  if (controllerCount > 0) await display.letter(0, '-')
  if (controllerCount > 1) await display.letter(1, '0')
  if (controllerCount > 2) await display.letter(2, '6')
  if (controllerCount > 3) await display.letter(3, 'f')
  await delay(durationMs)
}

async function displayTempCWithDecimal(display, controllerCount, durationMs) {
  // Example temperature display in C.
  if (controllerCount > 0) await display.letter(0, '3')
  if (controllerCount > 1) await display.letter(1, '5' + '.')
  if (controllerCount > 2) await display.letter(2, '2')
  if (controllerCount > 3) await display.letter(3, 'c')
  await delay(durationMs)
}

async function displayNegativeTempCNoDecimal(display, controllerCount, durationMs) {
  // Example negative temperature display in C with no decimals.
  if (controllerCount > 0) await display.letter(0, '-')
  if (controllerCount > 1) await display.letter(1, '4')
  if (controllerCount > 2) await display.letter(2, '9')
  if (controllerCount > 3) await display.letter(3, 'c')
  await delay(durationMs)
}

async function displayPositiveTempCNoDecimal(display, controllerCount, durationMs) {
  if (controllerCount > 0) await display.letter(0, '+')
  if (controllerCount > 1) await display.letter(1, '2')
  if (controllerCount > 2) await display.letter(2, '4')
  if (controllerCount > 3) await display.letter(3, 'z')
  await delay(durationMs)
}

async function displayFullYear(display, controllerCount, durationMs) {
  const now = new Date()
  const year = String(now.getFullYear())
  if (controllerCount > 0) await display.letter(0, year.charAt(0))
  if (controllerCount > 1) await display.letter(1, year.charAt(1))
  if (controllerCount > 2) await display.letter(2, year.charAt(2))
  if (controllerCount > 3) await display.letter(3, year.charAt(3) + '.')
  await delay(durationMs)
}

async function displayMonthDay(display, controllerCount, durationMs) {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const dayOfMonth = String(now.getDate()).padStart(2, '0')
  if (controllerCount > 0) await display.letter(0, month.charAt(0))
  if (controllerCount > 1) await display.letter(1, month.charAt(1) + '.')
  if (controllerCount > 2) await display.letter(2, dayOfMonth.charAt(0))
  if (controllerCount > 3) await display.letter(3, dayOfMonth.charAt(1))
  await delay(durationMs)
}

async function displayTime24H(display, controllerCount, durationMs) {
  let now = new Date()
  const msStart = now.getTime()
  for (let i = 0; i < 5; i++) {
    for (let fc = 0; fc < 4; fc++) {
      const modifier = (fc % 2) ? ':' : ''
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      if (controllerCount > 0) await display.letter(0, hours.charAt(0))
      if (controllerCount > 1) await display.letter(1, hours.charAt(1) + modifier)
      if (controllerCount > 2) await display.letter(2, minutes.charAt(0))
      if (controllerCount > 3) await display.letter(3, minutes.charAt(1))
      for (let dc = 0; dc < 10; dc++) {
        now = new Date()
        if ((now.getTime() - msStart) > durationMs) return
        await delay(50)
      }
    }
  }
}

async function displayTime12H(display, controllerCount, durationMs) {
  let now = new Date()
  const msStart = now.getTime()
  for (let i = 0; i < 5; i++) {
    for (let fc = 0; fc < 4; fc++) {
      let hours = now.getHours()
      const amPm = hours >= 12 ? 'p' : 'a'
      if (hours === 0) hours = 12
      if (hours > 12) hours -= 12
      // ensure padded to 2 characters.
      hours = String(hours).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      const colon = (fc % 2) ? ':' : ''
      if (controllerCount > 0) await display.letter(0, hours.charAt(0))
      if (controllerCount > 1) await display.letter(1, hours.charAt(1) + colon)
      if (controllerCount > 2) await display.letter(2, minutes.charAt(0))
      if (controllerCount > 3) await display.letter(3, minutes.charAt(1) + amPm)
      for (let dc = 0; dc < 10; dc++) {
        now = new Date()
        if ((now.getTime() - msStart) > durationMs) return
        await delay(50)
      }
    }
  }
}
const font_7Segment = buildCustomOledFont(allCharacters_7Segmentegment)
const fontOriginal = buildCustomOledFont(allCharactersOriginalFont)
const font = fontOriginal
const m = new Max7219({
  font,
  device: '/dev/spidev0.0',
  reverseControllerOrdering: false,
  controllerCount,
  transform:Transforms.counterClockwise90
})



async function clock() {

  await m.reset()
  await m.setIntensity(6)

  let count = 100
  while (--count) {

    const tempDuration = 1500
    const dateDuration = 2000
    const timeDuration = 3000

    // Example temperature display in F.
    await displayTempFNoDecimal(m, controllerCount, tempDuration)

    await displayNegativeTempFNoDecimal(m, controllerCount, tempDuration)

    // Example temperature display in C.
    await displayTempCWithDecimal(m, controllerCount, tempDuration)

    // Example negative temperature display in C with no decimals.
    await displayNegativeTempCNoDecimal(m, controllerCount, tempDuration)

    // Example positive temperature display in C with no decimals.
    await displayPositiveTempCNoDecimal(m, controllerCount, tempDuration)

    await displayFullYear(m, controllerCount, dateDuration)

    await displayMonthDay(m, controllerCount, dateDuration)

    await displayTime24H(m, controllerCount, timeDuration)

    await displayTime12H(m, controllerCount, timeDuration)
  }
}

clock()