'use strict'

/**
 * MAX7219 / MAX7221 serial LED display driver register addresses.
 *
 * @readonly
 * @enum {number}
 */
const Registers = Object.freeze({
  /** No-operation register (used for cascading daisy-chained controllers). */
  NoOp: 0x00,
  /** Digit 0 / Row 0 LED data register. */
  Digit0: 0x01,
  /** Digit 1 / Row 1 LED data register. */
  Digit1: 0x02,
  /** Digit 2 / Row 2 LED data register. */
  Digit2: 0x03,
  /** Digit 3 / Row 3 LED data register. */
  Digit3: 0x04,
  /** Digit 4 / Row 4 LED data register. */
  Digit4: 0x05,
  /** Digit 5 / Row 5 LED data register. */
  Digit5: 0x06,
  /** Digit 6 / Row 6 LED data register. */
  Digit6: 0x07,
  /** Digit 7 / Row 7 LED data register. */
  Digit7: 0x08,
  /** BCD decode mode control register (`0x00` = no-decode matrix mode). */
  DecodeMode: 0x09,
  /** Display brightness intensity control register (`0x00`–`0x0F`). */
  Intensity: 0x0A,
  /** Scan-limit register controlling active digits/rows (`0x00`–`0x07`). */
  ScanLimit: 0x0B,
  /** Shutdown mode register (`0x00` = shutdown, `0x01` = normal operation). */
  Shutdown: 0x0C,
  /** Display test register (`0x00` = normal operation, `0x01` = all LEDs on). */
  DisplayTest: 0x0F
})

exports.Registers = Registers
