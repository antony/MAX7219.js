'use strict'
const delay = ms => new Promise(r => setTimeout(r, ms))
const {Max7219, Transforms} = require('..')
const controllerCount = 4
const chipTransform = Transforms.counterClockwise90
const setTransform = Transforms.identity
const m = new Max7219({
  font: 'cp437',
  device: '/dev/spidev0.0',
  reverseControllerOrder: false,
  controllerCount: controllerCount,
  transform: chipTransform
})

//==============================================================
// These glphys are generated with 90 degree rotation
// which is the default rotation for a font.
//==============================================================
const colon = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x14]
//const colon =   [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x22]
const space = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]
const decimal = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x40]
const am = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x02]
const pm = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x20]

const letter_C = [0x00, 0x3E, 0x41, 0x41, 0x41, 0x22, 0x00, 0x00]
const letter_F = [0x00, 0x7F, 0x09, 0x09, 0x01, 0x01, 0x00, 0x00]
const plus = [0x00, 0x08, 0x08, 0x3E, 0x08, 0x08, 0x00, 0x00]
const minus = [0x00, 0x08, 0x08, 0x08, 0x08, 0x08, 0x00, 0x00]
const zero = [0x00, 0x3E, 0x41, 0x41, 0x41, 0x3E, 0x00, 0x00]
const one = [0x00, 0x42, 0x41, 0x7F, 0x40, 0x40, 0x00, 0x00]
const two = [0x00, 0x72, 0x49, 0x49, 0x49, 0x46, 0x00, 0x00]
const three = [0x00, 0x22, 0x41, 0x49, 0x49, 0x36, 0x00, 0x00]
const four = [0x00, 0x0F, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x00]
const five = [0x00, 0x27, 0x49, 0x49, 0x49, 0x31, 0x00, 0x00]
const six = [0x00, 0x3E, 0x49, 0x49, 0x49, 0x32, 0x00, 0x00]
const seven = [0x00, 0x03, 0x01, 0x01, 0x01, 0x7F, 0x00, 0x00]
const eight = [0x00, 0x36, 0x49, 0x49, 0x49, 0x36, 0x00, 0x00]
const nine = [0x00, 0x26, 0x49, 0x49, 0x49, 0x3E, 0x00, 0x00]

const baseCharacters = {
  '\x00': space,
  ' ': space,
  'c': letter_C,
  'f': letter_F,
  'C': letter_C,
  'F': letter_F,
  '-': minus,
  '+': plus,
  '0': zero,
  '1': one,
  '2': two,
  '3': three,
  '4': four,
  '5': five,
  '6': six,
  '7': seven,
  '8': eight,
  '9': nine
}

const modifiers = {
  ' ': space, // support character followed by space
  '.': decimal, // support character followed by decimal for decimal display
  'a': am, // support character followed by a for AM (12 hour time)
  'p': pm, // support character followed by p for PM (12 hour time)
  ':': colon // support character followed by : for time display
}

function buildGlyphTable(baseCharacters, modifiers) {
  const table = {}
  for (const [baseKey, baseMatrix] of Object.entries(baseCharacters)) {
    // Add the character matrix standalone.
    table[baseKey] = baseMatrix
    for (const [modifierKey, modifierMatrix] of Object.entries(modifiers)) {
      // Next add modifier entries with the modifier matrix ORed with the base.  Ex '2 ', '  ', '5a', '3:', '7.'
      table[baseKey + modifierKey] = baseMatrix.map((e, i) => e | modifierMatrix[i])
    }
  }
  return table
}

async function displayTempFNoDecimal(display, controllerCount, glyphs, transform) {
  // Example temperature display in F.
  if (controllerCount > 0) await display.set(0, glyphs[1], {
    transform
  })
  if (controllerCount > 1) await display.set(1, glyphs[0], {
    transform
  })
  if (controllerCount > 2) await display.set(2, glyphs[8], {
    transform
  })
  if (controllerCount > 3) await display.set(3, glyphs['F'], {
    transform
  })
  await delay(2000)
}

async function displayTempCWithDecimal(display, controllerCount, glyphs, transform) {
  // Example temperature display in C.
  if (controllerCount > 0) await display.set(0, glyphs[3], {
    transform
  })
  if (controllerCount > 1) await display.set(1, glyphs[8 + '.'], {
    transform
  })
  if (controllerCount > 2) await display.set(2, glyphs[6], {
    transform
  })
  if (controllerCount > 3) await display.set(3, glyphs['C'], {
    transform
  })
  await delay(2000)
}

async function displayTempCNoDecimal(display, controllerCount, glyphs, transform) {
  // Example temperature display in C.
  if (controllerCount > 0) await display.set(0, glyphs[3], {
    transform
  })
  if (controllerCount > 1) await display.set(1, glyphs[8], {
    transform
  })
  if (controllerCount > 2) await display.set(2, glyphs[6], {
    transform
  })
  if (controllerCount > 3) await display.set(3, glyphs['C'], {
    transform
  })
  await delay(2000)
}

async function displayNegativeTempCNoDecimal(display, controllerCount, glyphs, transform) {
  // Example negative temperature display in C with no decimals.
  if (controllerCount > 0) await display.set(0, glyphs['-'], {
    transform
  })
  if (controllerCount > 1) await display.set(1, glyphs[1], {
    transform
  })
  if (controllerCount > 2) await display.set(2, glyphs[5], {
    transform
  })
  if (controllerCount > 3) await display.set(3, glyphs['C'], {
    transform
  })
  await delay(2000)
}

async function displayPositiveTempCNoDecimal(display, controllerCount, glyphs, transform) {
  // Example positive temperature display in C with no decimals.
  if (controllerCount > 0) await display.set(0, glyphs['+'], {
    transform
  })
  if (controllerCount > 1) await display.set(1, glyphs[2], {
    transform
  })
  if (controllerCount > 2) await display.set(2, glyphs[4], {
    transform
  })
  if (controllerCount > 3) await display.set(3, glyphs['C'], {
    transform
  })
  await delay(2000)
}


async function clock() {
  const transform = setTransform
  const glyphs = buildGlyphTable(baseCharacters, modifiers)
  await m.reset()
  await m.setIntensity(2)

  let count = 100
  while (--count) {
    // Example temperature display in F.
    await displayTempFNoDecimal(m, controllerCount, glyphs, transform)

    // Example temperature display in C.
    await displayTempCWithDecimal(m, controllerCount, glyphs, transform)

    // Example negative temperature display in C with no decimals.
    await displayNegativeTempCNoDecimal(m, controllerCount, glyphs, transform)

    // Example positive temperature display in C with no decimals.
    await displayPositiveTempCNoDecimal(m, controllerCount, glyphs, transform)

    let now = new Date()
    const year = now.getFullYear()
    const yearThoundands = Math.trunc(year / 1000)
    const yearHundreds = Math.trunc(year / 100) % 10
    const yearTens = Math.trunc((year % 100) / 10)
    const yearOnes = Math.trunc(year % 10)
    if (controllerCount > 0) await m.set(0, glyphs[yearThoundands], {
      transform
    })
    if (controllerCount > 1) await m.set(1, glyphs[yearHundreds], {
      transform
    })
    if (controllerCount > 2) await m.set(2, glyphs[yearTens], {
      transform
    })
    if (controllerCount > 3) await m.set(3, glyphs[yearOnes + '.'], {
      transform
    })
    await delay(2000)

    const month = now.getMonth() + 1
    const dayOfMonth = now.getDate()
    if (controllerCount > 0) await m.set(0, glyphs[Math.trunc(month / 10)], {
      transform
    })
    if (controllerCount > 1) await m.set(1, glyphs[(month % 10) + '.'], {
      transform
    })
    if (controllerCount > 2) await m.set(2, glyphs[Math.trunc(dayOfMonth / 10)], {
      transform
    })
    if (controllerCount > 3) await m.set(3, glyphs[(dayOfMonth % 10) /* + '.'*/ ], {
      transform
    })
    await delay(2000)

    for (let i = 0; i < 5; i++) {
      for (let fc = 0; fc < 4; fc++) {
        const modifier = (fc % 2) ? ':' : ''
        now = new Date()
        let hours = now.getHours()
        let minutes = now.getMinutes()

        if (controllerCount > 0) await m.set(0, glyphs[Math.trunc(hours / 10)], {
          transform
        })
        if (controllerCount > 1) await m.set(1, glyphs[Math.trunc(hours % 10) + modifier], {
          transform
        })
        if (controllerCount > 2) await m.set(2, glyphs[Math.trunc(minutes / 10)], {
          transform
        })
        if (controllerCount > 3) await m.set(3, glyphs[Math.trunc(minutes % 10)], {
          transform
        })
        await delay(500)
      }
    }
    await delay(100)

    for (let i = 0; i < 5; i++) {
      for (let fc = 0; fc < 4; fc++) {
        const modifier = (fc % 2) ? ':' : ''
        const now = new Date()
        let hours = now.getHours()
        let minutes = now.getMinutes()
        let isPm = hours >= 12
        if (hours === 0) hours = 12
        if (hours > 12) hours -= 12
        const hourUpper = Math.trunc(hours / 10)
        const hourUpperKey = hourUpper >= 0 ? hourUpper.toString() : ' '
        const minuteLowerKey = Math.trunc(minutes % 10).toString() + (isPm ? 'p' : 'a')
        if (controllerCount > 0) await m.set(0, glyphs[hourUpperKey], {
          transform
        })
        if (controllerCount > 1) await m.set(1, glyphs[Math.trunc(hours % 10).toString() + modifier], {
          transform
        })
        if (controllerCount > 2) await m.set(2, glyphs[Math.trunc(minutes / 10).toString()], {
          transform
        })
        if (controllerCount > 3) await m.set(3, glyphs[minuteLowerKey], {
          transform
        })
        await delay(500)
      }
    }
    await delay(100)
  }
}

clock()