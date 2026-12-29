## Max7219

![publish](https://github.com/antony/MAX7219.js/workflows/publish/badge.svg)

***Important:  Version 3.0.0 is a breaking change as the default rotation for displays changed from 90 degrees to 0 degrees.  All examples have been updated to reflect this change.  For other changes, please see CHANGELOG.md.***

Display driver for MAX7219 designed for Raspberry Pi.

Uses Promises and works on Node.js `>= 18.0.0`. Powered by 64-bit `BigInt` bitboards, multi-controller `Renderer` + synchronized `Animator` clocks, composable `Transform` pipelines, flexible controller ordering, `oled-font-pack` adapters, and batched SPI frame transfers.

### Installing

```bash
  npm install --save max7219-display
```

### Configuring your PI

If you haven't already, enter `raspi-config` and enable `SPI` under `I/O Configuration`.

Check in `/dev` if the devices installed successfully:
```shell
$ ls -l /dev/spi*
crw-rw---- 1 root spi 153, 0 Aug 14 22:22 /dev/spidev0.0
crw-rw---- 1 root spi 153, 1 Aug 14 22:22 /dev/spidev0.1
```

Then, wire your display(s) in using the following diagram (for a Pi < 2 the wiring is the same, there are just fewer pins.)

![max7219 pi3 wiring diagram](https://i.imgur.com/N8GwqnK.png "Wiring the MAX7219 to the Raspberry Pi")

This diagram shows a single matrix (of 8 displays). You can daisy-chain as many of these as your PI can handle, and set `controllerCount` (below) to match that unit. For the example above, you would set `controllerCount = 1`.

### Usage

See the `examples` folder for concrete examples.

```js
'use strict'

const { Max7219, Transforms } = require('max7219-display')
const m = new Max7219({
  device: '/dev/spidev0.0',
  controllerCount: 4,
  transform: Transforms.counterClockwise90,
  font: 'cp437'
})

async function init () {
  await m.reset()
  const letters = 'HIYA'.split('')
  for (let i = 0; i < letters.length; i++) {
    await m.letter(i, letters[i])
  }
}

init()
```

### Custom characters

You can generate custom characters using the [Custom character generator](https://antony.github.io/MAX7219.js/), which includes in-place 90° CW/CCW rotation, Invert, Clear, LED color selection, and an option to adjust output for CW-wired displays.

Take the array output from this generator (or a 64-bit `BigInt`, 16-char hex string, or 8-byte array) and feed it to the `set()` method:

```js
'use strict'

const { Max7219 } = require('max7219-display')
const m = new Max7219({ device: '/dev/spidev0.0', controllerCount: 4 })

const myMatrix = [
  [0,0,0,0,0,0,0,0],
  [0,0,0,0,0,1,0,0],
  [0,0,1,0,0,0,1,0],
  [0,0,0,0,0,0,1,0],
  [0,0,0,0,0,0,1,0],
  [0,0,1,0,0,0,1,0],
  [0,0,0,0,0,1,0,0],
  [0,0,0,0,0,0,0,0]
]

async function init () {
  await m.reset(0)
  await m.set(0, myMatrix)
}

init()
```

### Package Exports

```js
const {
  Renderer,
  Animator,
  Max7219,
  Transform,
  TransformBuilder,
  Transforms,
  normalizeRotate,
  Max7219FontAdapter,
  OledFontAdapter,
  createFontAdapter,
  Bitboard8x8,
  Registers,
  getFont
} = require('max7219-display')
```

### Config (`Max7219`)

`new Max7219(options)` accepts the following configuration properties:

| Property               | default             | options                                                                                 | meaning                                                      |
| ---------------------- | ------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| device                 | `'/dev/spidev0.0'`  | string                                                                                  | SPI device path                                              |
| controllerCount        | `1`                 | positive integer                                                                        | How many individual units you have in your daisy-chain array |
| transform              | `null`              | `Transform` preset (`Transforms.*`) or `TransformBuilder` result                        | Global transformation applied to every controller unless bypassed |
| controllerTransforms   | `null`              | `{ [controllerIndex]: Transform }` or `Array<Transform \| null>`                        | Sparse map or array of per-controller transform overrides keyed by logical controller index (`0..controllerCount-1`) |
| reverseControllerOrder | `false`             | boolean                                                                                 | Reverses logical-to-physical SPI controller addressing order when `controllerOrder` is not set |
| controllerOrder        | `null`              | `number[]` permutation of `0..controllerCount-1`                                        | Explicit mapping from logical controller index `c` to physical SPI slot `controllerOrder[c]` (e.g., `[0, 1, 2, 3, 7, 6, 5, 4]` for a 2×4 serpentine grid). Takes precedence over `reverseControllerOrder`. |
| font                   | `'sinclair'`        | `'sinclair'`, `'cp437'`, `'lcd'`, `'ukr'`, `'tiny'`, `oled-font-pack` font, or adapter | Default font used for `letter()`, `display()`, `scroll()`, and `buildTextBoards()` |

### Properties (Getters & Setters)

`Max7219` stores internal state in `_`-prefixed backing fields and exposes validated public accessors so display orientation and controller routing can be updated safely at runtime:

| Property               | Access      | Type                                           | Description                                                  |
| ---------------------- | ----------- | ---------------------------------------------- | ------------------------------------------------------------ |
| controllerCount        | Read-only   | `number`                                       | Number of daisy-chained MAX7219 controllers configured at construction. |
| reverseControllerOrder | Read / Write| `boolean`                                      | Reverses logical-to-physical SPI slot mapping when `controllerOrder` is `null`. Coerced to boolean on assignment. |
| controllerOrder        | Read / Write| `number[] \| null`                             | Returns a defensive copy of the permutation array (or `null`). Validated for length, bounds, and duplicates on assignment. |
| controllerTransforms   | Read / Write| `Array<Transform \| null>`                     | Returns a defensive copy of the per-controller transform array. Accepts a sparse `{ [index]: Transform }` map, array, or `null`/`undefined` on assignment. |
| fontAdapter            | Read / Write| `Max7219FontAdapter \| OledFontAdapter`        | Active font adapter instance (must expose `.getMatrix()`). Use `installFont()` to switch by font name or `oled-font-pack` object. |
| transform              | Read / Write| `Transform \| null`                            | Global transform applied to all controllers unless bypassed. Validated on assignment. |

```js
m.reverseControllerOrder = true
m.controllerOrder = [0, 1, 2, 3, 7, 6, 5, 4]
m.controllerTransforms = { 0: Transforms.flipHorizontal, 3: Transforms.rotate180 }
m.transform = Transforms.rotate90
m.installFont('tiny')
m.fontAdapter = Max7219.createFontAdapter('cp437')
```

### Hardware Control Methods

#### `reset([controller])`
Initializes scan limit (`7`), no-decode matrix mode, clears all digits, sets intensity to `3`, and wakes the controller(s) into normal operating mode.
* `controller` *(optional, `number`)*: Zero-based logical controller index. Omit to reset all controllers.

```js
await m.reset()    // Reset all controllers
await m.reset(0)   // Reset logical controller 0 only
```

#### `clear([controller])`
Turns off all LEDs (`0x00`) across `Digit0`–`Digit7`.
* `controller` *(optional, `number`)*: Zero-based logical controller index. Omit to clear all controllers.

```js
await m.clear()    // Clear all controllers
await m.clear(2)   // Clear logical controller 2 only
```

#### `setIntensity(brightness)` / `setIntensity(controller, brightness)`
Sets LED display brightness (`0`–`15`). Accepts either `(brightness)` to broadcast to all controllers or `(controller, brightness)` to target one controller.

```js
await m.setIntensity(8)      // Set all controllers to brightness 8
await m.setIntensity(1, 15)  // Set logical controller 1 to max brightness
```

#### `displayTest(enable)` / `displayTest(controller, enable)`
Toggles MAX7219 Display Test mode (illuminates all LEDs at full brightness regardless of register contents). Accepts either `(enable)` for all controllers or `(controller, enable)` for a specific controller.

```js
await m.displayTest(true)      // Enable display test on all controllers
await m.displayTest(0, false)  // Disable display test on logical controller 0
```

#### `shutdown(enable)` / `shutdown(controller, enable)`
Puts the MAX7219 into low-power shutdown mode (`true`, blanking LEDs while preserving register contents) or wakes it into normal operating mode (`false`). Accepts either `(enable)` for all controllers or `(controller, enable)` for a specific controller.

```js
await m.shutdown(true)      // Put all controllers into low-power shutdown
await m.shutdown(0, false)  // Wake logical controller 0 into normal mode
```

### Rendering & Display Methods

All rendering and scrolling methods strictly validate their arguments and options (`TypeError` for invalid types such as non-boolean flags, non-integer indices, or non-object options; `RangeError` for out-of-bounds values).

#### `set(controller, matrixOrBoard, [options])`
Parses any supported matrix representation (`64-bit BigInt`, 16-character hex string, 8-row byte/hex/binary array, or 8×8 2D array), runs it through the active transform pipeline, and writes it to `controller`.

| Option                    | default | type               | meaning                                                      |
| ------------------------- | ------- | ------------------ | ------------------------------------------------------------ |
| transform                 | `null`  | `Transform \| null`| One-off local transform applied before controller and global transforms |
| bypassControllerTransform | `false` | `boolean`          | Skips `controllerTransforms[controller]` when `true`           |
| bypassTransform           | `false` | `boolean`          | Skips global `transform` when `true`                         |
| lsbFirst                  | `false` | `boolean`          | Sends least-significant byte first (`Digit0` = byte 0) when `true` |

```js
await m.set(0, myMatrix)
await m.set(1, '0xFF818181818181FF', { transform: Transforms.rotate90 })
await m.set(2, 0x0102040810204080n, { bypassTransform: true, lsbFirst: true })
```

#### `installFont(font)`
Validates and updates the default font adapter from a built-in font name (`'sinclair'`, `'cp437'`, `'lcd'`, `'ukr'`, `'tiny'`), a compliant `oled-font-pack` font object, or a pre-built font adapter instance:

```js
m.installFont('tiny')
m.installFont(myOledFont)
```

#### `letter(controller, char, [options])`
Renders a single character, finite number (coerced to string, e.g., `7` → `'7'`), or multi-character `oled-font-pack` ligature onto `controller`. Accepts all `set()` options plus `font` to override the font for a single call without mutating the instance font:

```js
await m.letter(0, 'A')
await m.letter(1, 7)
await m.letter(2, 'B', { font: 'tiny', transform: Transforms.rotate180 })
```

#### `display(text, [startOrOptions], [lengthOrOptions], [maybeOptions])`
Displays a static substring across the available controllers, padding unused trailing controllers with spaces. Supports both the modern options object and legacy positional arguments:

```js
await m.display('HELLO')
await m.display('HELLO', { start: 1, length: 4, font: 'tiny', transform: Transforms.rotate180 })
await m.display('HELLO', 1, 4)
await m.display('HELLO', 1, 4, { font: 'tiny' })
```

#### `buildTextBoards(text, [options])`
Converts a text string into an array of 64-bit `BigInt` bitboards (`bigint[]`) using the configured font adapter (or optional per-call `font`), with optional per-glyph `glyphTransform` applied. Useful for pre-rasterizing sprites or combining custom frames with text before passing to `scroll()` or `Renderer`.

| Option         | default | type                                                                                  | meaning                                                      |
| -------------- | ------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| glyphTransform | `null`  | `Transform \| null`                                                                   | Optional transform applied to each character glyph           |
| font           | `null`  | `'sinclair'`, `'cp437'`, `'lcd'`, `'ukr'`, `'tiny'`, `oled-font-pack` font, or adapter | Optional per-call font override                              |

```js
const boards = m.buildTextBoards('HI!', {
  font: 'lcd',
  glyphTransform: Transforms.counterClockwise90
})
```

#### `scroll(textOrBoards, [options])`
Smoothly scrolls either a text string **or** an array of 64-bit `BigInt` bitboards / matrices horizontally across all daisy-chained controllers. Frame writes are batched into 8 SPI transfers per frame and memoized on pass 0 whenever `loop` is `true` or an integer `> 1`. When `scrollIncrement > 1` does not evenly divide the scroll distance, the final frame automatically snaps to the exact target boundary so content exits cleanly (when `scrollOut: true`) or aligns flush with the display edge (when `scrollOut: false`).

```js
// Scroll once and resolve (default loop: false)
await m.scroll('HELLO WORLD')

// Scroll endlessly
await m.scroll('HELLO WORLD', { loop: true })

// Scroll exactly 3 times and resolve
await m.scroll('ALERT!', { loop: 3, speed: 60 })

// Scroll a banner onto the display and keep the trailing text visible
await m.scroll('SYSTEM READY', { scrollOut: false, speed: 60 })

// Scroll custom sprites mixed with pre-built text bitboards once
const heart = 0x0066FFFF7E3C1800n
const frames = [heart, ...m.buildTextBoards('PI'), heart]
await m.scroll(frames, { scrollIn: true, speed: 60 })
```

Scroll has the following options:

| Option                    | default  | options                                                                                 | meaning                                                      |
| ------------------------- | -------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| loop                      | `false`  | `boolean \| number`                                                                     | Play once when `false` (or `1`), loop endlessly when `true`, or repeat `N` passes when given a positive integer (`>= 1`) |
| speed                     | `100`    | non-negative finite number                                                              | Milliseconds delay between next movement                     |
| scrollIn                  | `false`  | boolean                                                                                 | If `true`, prepends blank columns equal to the display width so content scrolls in from a blank display |
| scrollOut                 | `true`   | boolean                                                                                 | Scrolls content completely off the display when `true`, or stops once the trailing edge aligns flush with the display edge when `false` |
| scrollIncrement           | `1`      | finite number (`1` – `8 * controllerCount`)                                             | Number of pixel columns scrolled per frame (clamped to `[1, 8 * controllerCount]`; snaps final frame to exact end boundary when needed) |
| direction                 | `'left'` | `'left'`, `'right'`                                                                     | Horizontal scroll direction across the display               |
| glyphTransform            | `null`   | `Transform`                                                                             | Transform applied to each individual 8×8 character glyph or bitboard prior to loading into the scroll buffer |
| transform                 | `null`   | `Transform`                                                                             | One-off transform applied to each controller window during this scroll |
| bypassControllerTransform | `false`  | boolean                                                                                 | Skips configured `controllerTransforms` during this scroll   |
| bypassTransform           | `false`  | boolean                                                                                 | Skips configured global `transform` during this scroll       |
| lsbFirst                  | `false`  | boolean                                                                                 | Sends least-significant byte first (`Digit0` = byte 0)       |
| font                      | `null`   | `'sinclair'`, `'cp437'`, `'lcd'`, `'ukr'`, `'tiny'`, `oled-font-pack` font, or adapter | Optional per-call font override when scrolling a text string |

### Synchronized Animations (`Renderer` & `Animator`)

Animations are split into two classes so multiple controllers stay synchronized on a single shared clock while leaving any unanimated controllers on the daisy chain untouched (`NoOp` padded):

* **`Renderer`**: Binds a `Max7219` driver instance, a target `controllerId`, an immutable `boards` array, and render options (`transform`, `startIndex`, `lsbFirst`, etc.), while tracking its own playback cursor so the same `boards` array can be reused across multiple controllers with independent phase offsets or transforms.
* **`Animator`**: Owns a single `duration` clock and steps one or more `Renderer` instances sequentially in lockstep.

#### `Renderer` API

`new Renderer(max7219, controllerId, boards, [options])`

| Parameter / Option   | default | type               | meaning                                                      |
| -------------------- | ------- | ------------------ | ------------------------------------------------------------ |
| max7219              | —       | `Max7219`          | Driver instance exposing `.set()`                            |
| controllerId         | —       | `number`           | Non-negative integer target controller index                 |
| boards               | —       | `Array`            | Non-empty array of 8×8 boards (`BigInt`, hex strings, byte arrays, or 8×8 matrices); frozen internally |
| options.startIndex   | `0`     | `number`           | Zero-based starting board offset within `boards`             |
| options.transform    | `null`  | `Transform \| null`| Optional transform passed to `max7219.set()` on each step    |
| options.*            | —       | `RenderOptions`    | Any additional `set()` options (`lsbFirst`, `bypassTransform`, `bypassControllerTransform`) |

* **Getters**: `max7219`, `controllerId`, `boards` (frozen), `startIndex`, `options` (defensive copy), `cursor`, `remaining`.
* **Methods**:
  * `renderer.step([cycle = true])` — Renders the board at `cursor` via `max7219.set()` and advances `cursor`. Wraps continuously when `cycle` is `true`; decrements `remaining` and returns `false` once exhausted when `cycle` is `false`.
  * `renderer.reset()` — Resets `cursor` back to `startIndex` and `remaining` back to `boards.length`.

#### `Animator` API

`new Animator(renderers, [options])`

* `renderers` *(`Renderer | Renderer[]`)*: Single `Renderer` or non-empty array of `Renderer` instances.
* `options.duration` *(`number`, default `500`)*: Positive finite frame duration in milliseconds.

* **Getters & Setters**:
  * `renderers` *(read-only)* — Defensive copy of attached `Renderer` instances.
  * `duration` *(read / write)* — Frame duration in milliseconds between synchronized ticks (validated on assignment).
  * `isPlaying` *(read-only)* — `true` while running (`start()`, `resume()`, or `playOnce()`).
* **Methods**:
  * `animator.addRenderer(renderer)` — Adds another `Renderer` to the synchronized clock (returns `this`).
  * `animator.removeRenderer(renderer)` — Removes a `Renderer` from the clock (returns `true` if found).
  * `animator.start()` — Resets all attached renderers and starts looping all controllers in lockstep.
  * `animator.pause()` — Pauses playback on current frames without resetting renderer cursors.
  * `animator.resume()` — Resumes a paused looping animation from each renderer's current cursor.
  * `animator.playOnce()` — Plays through all renderers once in lockstep and returns a `Promise<void>` that resolves when the longest sequence finishes (or immediately if `stop()` is called early).
  * `animator.stop()` — Stops playback, clears any pending timer, and resolves any pending `playOnce()` Promise.

```js
const { Max7219, Transforms, Renderer, Animator } = require('max7219-display')

const m = new Max7219({ controllerCount: 4 })

// Reuse a single board sequence across multiple controllers with phase offsets and transforms
const spinner = [0x01n, 0x02n, 0x04n, 0x08n]
const alert = [0xFF81BDDBDBBD81FFn, 0n]

const anim = new Animator([
  new Renderer(m, 0, spinner, { startIndex: 0 }),
  new Renderer(m, 1, spinner, { startIndex: 1, transform: Transforms.rotate90 }),
  new Renderer(m, 2, alert),
  new Renderer(m, 3, m.buildTextBoards('GO!'))
], { duration: 150 })

await m.reset()
await anim.playOnce() // Run one complete pass across all 4 controllers
anim.start()          // Start synchronized continuous loop
```

### Static Helper Methods (`Max7219`)

* **`Max7219.emptyMatrix()`**: Returns a blank 8-element zero-filled matrix (`[0, 0, 0, 0, 0, 0, 0, 0]`).
* **`Max7219.emptyMatrixBigInt()`**: Returns a blank 64-bit unsigned zero bitboard (`0n`).
* **`Max7219.convertToBigInt(input)`**: Converts a `BigInt`, 16-digit hex string, 8-row byte/binary/hex array, or 8×8 2D array into an unsigned 64-bit `BigInt` bitboard.
* **`Max7219.createFontAdapter(fontNameOrFont)`**: Instantiates a `Max7219FontAdapter` (for built-in font names `'sinclair'`, `'cp437'`, `'lcd'`, `'ukr'`, `'tiny'`), an `OledFontAdapter` (for compliant `oled-font-pack` font objects), or returns an existing font adapter unchanged.

### Built-in Fonts & Font Adapters (`getFont`, `Max7219FontAdapter`, `OledFontAdapter`)

Five built-in bitmap fonts are included via `getFont(fontName)`:
* `'sinclair'` *(default)* — Sinclair ZX Spectrum 8×8 font (`0x20`–`0x7E`)
* `'cp437'` — IBM PC / DOS Code Page 437 full 256-glyph 8×8 font (`0x00`–`0xFF`)
* `'lcd'` — HD44780-style 8×8 LCD font (`0x20`–`0x7F`)
* `'ukr'` — Cyrillic Ukrainian CP866/CP1125-style 8×8 font (`0x00`–`0xFF`)
* `'tiny'` — Compact 4×8 bitmap font (`0x20`–`0x7F`)

`OledFontAdapter` also supports `oled-font-pack` font objects (`width <= 8`, `height <= 8`) and dynamically merges multi-character strings (e.g., `'3.'`, `'4:'`) via bitwise OR into a single 8×8 glyph, caching merged results internally without mutating the source font object.

### Bitboard Utilities (`Bitboard8x8`)

`Bitboard8x8` exposes low-level O(1) bitwise transformations, serializers/deserializers, and JSON helpers for 64-bit bitboards and 8×8 matrices:
* **Bitwise `BigInt` Transforms**: `transposeBigInt`, `flipHorizontalBigInt`, `flipVerticalBigInt`, `flipBothBigInt`, `rotate90ClockwiseBigInt`, `rotate90CounterClockwiseBigInt`, `rotate180BigInt`
* **Immutable 2D Matrix Transforms**: `flipHorizontalMatrix`, `flipVerticalMatrix`, `flipBothMatrix`, `rotate90ClockwiseMatrix`, `rotate90CounterClockwiseMatrix`, `rotate180Matrix`
* **Deserializers (`-> BigInt`)**: `rowsToBigInt`, `rowsToBigIntMSB`, `binaryRowsToBigInt`, `binaryRowsToBigIntMSB`, `hexRowsToBigInt`, `hexRowsToBigIntMSB`, `matrixToBigInt`, `matrixToBigIntMSB`, `booleanMatrixToBigInt`, `booleanMatrixToBigIntMSB`, `mixedRowsToBigInt`, `mixedRowsToBigIntMSB`
* **Serializers (`BigInt ->`)**: `bigIntToNumberRows`, `bigIntToNumberRowsMSB`, `bigIntToBinaryRows`, `bigIntToBinaryRowsMSB`, `bigIntToHexRows`, `bigIntToHexRowsMSB`, `bigIntToMatrix`, `bigIntToMatrixMSB`, `bigIntToBooleanMatrix`, `bigIntToBooleanMatrixMSB`, `bigInt64ToByteArrayMSB`, `bigInt64ToByteArrayLSB`
* **JSON & Auto-Detection**: `detectAndParseBitboard(input, options)`, `stringifyBitboardJSON(data, space)`, `parseBitboardJSON(jsonString, options)`

### Transforms (`Transforms`, `TransformBuilder`, & `normalizeRotate`)

`Max7219` uses immutable `Transform` pipelines applied in a 4-stage order:

1. `glyphTransform` *(in `scroll()` and `buildTextBoards()`)* — transforms each individual 8×8 character glyph or bitboard prior to concatenation.
2. Call-level `options.transform` — one-off local transform for a single `set()`, `letter()`, `display()`, `scroll()`, or `Renderer` call.
3. Per-controller `controllerTransforms[c]` — skipped when `bypassControllerTransform: true`.
4. Global `transform` — skipped when `bypassTransform: true`.

#### `Transforms` Presets
All presets on `Transforms` are frozen, pre-built `Transform` singletons:
* `Transforms.identity` — no-op (`0°`)
* `Transforms.clockwise90` / `Transforms.rotate90` — `90°` clockwise rotation
* `Transforms.rotate180` — `180°` rotation
* `Transforms.counterClockwise90` / `Transforms.rotate270` — `90°` counter-clockwise (`270°` clockwise) rotation
* `Transforms.flipHorizontal` — horizontal reflection (left-to-right across the vertical axis)
* `Transforms.flipVertical` — vertical reflection (top-to-bottom across the horizontal axis)
* `Transforms.flipBoth` — both horizontal and vertical reflection

#### `TransformBuilder` Methods
`Transform` has a private constructor (`new Transform()` throws a `TypeError`); use `new TransformBuilder()` to chain operations and call `.build()` to produce a frozen `Transform`:

* `.rotate(degrees)` — queues any rotation multiple of `90` (`0`, `90`, `180`, `270`, `-90`, `-180`, `-270`, etc.)
* `.clockwise90()` / `.clockwise180()` / `.clockwise270()` — queues clockwise rotations
* `.counterClockwise90()` / `.counterClockwise180()` / `.counterClockwise270()` — queues counter-clockwise rotations
* `.rotate180()` — queues a `180°` rotation
* `.flipHorizontal()` / `.flipVertical()` / `.flipBoth()` — queues axis reflections
* `.reset()` — clears all queued transformation steps from the builder
* `.build()` — returns an immutable `Transform` instance (with `.apply(bigInt)`)

```js
const { TransformBuilder, normalizeRotate } = require('max7219-display')

const custom = new TransformBuilder()
  .flipVertical()
  .rotate(90)
  .build()

normalizeRotate(-90) // => 270
```

### Testing & Building Docs

```bash
npm test
npm run test:spec
npm run test:watch
npm run test:coverage
npm run docs
```

### Credits

Credits to me and user 'lynniemagoo', but also based off an [original codebase](https://www.npmjs.com/package/max7219) by Victor Porov
