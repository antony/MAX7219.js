/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org. */

/**
 * Names of the five built-in 8x8 bitmap font tables included with `max7219-display`.
 */
export type BuiltInFontName = 'cp437' | 'sinclair' | 'lcd' | 'ukr' | 'tiny'

/**
 * 2D bitmap font table indexed by character code point, where each entry is an 8-element row byte array (`0x00`–`0xFF`).
 */
export type BitmapFontTable = number[][]

/**
 * Any supported 8x8 matrix or bitboard representation accepted by `Max7219.convertToBigInt()`, `set()`, `scroll()`, and `Renderer`:
 * - Unsigned or signed 64-bit `bigint` bitboard
 * - 16-character `0x`-prefixed hex string (e.g. `'0xFF818181818181FF'`)
 * - 8-row array of byte numbers, 8-bit binary strings, or 2-digit hex strings
 * - 8x8 2D array of `0 | 1` or `boolean` values
 */
export type BitboardInput =
  | bigint
  | string
  | Array<number | string | Array<0 | 1 | boolean>>

/**
 * Input format identifiers returned by `Bitboard8x8.detectAndParseBitboard()`.
 */
export type BitboardFormat =
  | 'hex64'
  | 'hexRows'
  | 'binaryRows'
  | 'numberRows'
  | 'matrix'
  | 'booleanMatrix'
  | 'mixedRows'

/**
 * Result returned by `Bitboard8x8.detectAndParseBitboard()`.
 */
export interface DetectedBitboard {
  /** Detected source format of the parsed bitboard input. */
  format: BitboardFormat
  /** Normalized 64-bit `bigint` bitboard value. */
  board: bigint
}

/**
 * Options for `Bitboard8x8.detectAndParseBitboard()`.
 */
export interface DetectOptions {
  /** Interprets row byte/bit order as most-significant-bit first when `true`. @default true */
  msb?: boolean
  /** Allows relaxed parsing of mixed row formats when `true`. @default false */
  lenient?: boolean
}

/**
 * Options for `Bitboard8x8.parseBitboardJSON()`.
 */
export interface ParseJSONOptions extends DetectOptions {
  /** Enforces strict JSON bitboard schema validation when `true`. @default false */
  strict?: boolean
}

/**
 * Compliant `oled-font-pack` font descriptor object (`width <= 8`, `height <= 8`).
 */
export interface OledFont {
  /** Glyph character width in pixels (`1`–`8`). */
  width: number
  /** Glyph character height in pixels (`1`–`8`). */
  height: number
  /** Ordered list of supported character strings corresponding to slices in `fontData`. */
  lookup: string[]
  /** Packed column-major bitmap bytes for all glyphs in `lookup`. */
  fontData: number[]
}

/**
 * Minimal driver interface required by `Renderer` to render frames onto a target controller.
 */
export interface Max7219DriverLike {
  /** Parses, transforms, and writes a 64-bit bitboard or matrix to `controller`. */
  set(controller: number, board: BitboardInput, options?: RenderOptions): Promise<void>
}

/**
 * Configuration options passed to `new Max7219(options)`.
 */
export interface Max7219MatrixOptions {
  /** Linux SPI device path. @default '/dev/spidev0.0' */
  device?: string
  /** Number of daisy-chained MAX7219 controllers (must be a positive integer). @default 1 */
  controllerCount?: number
  /** Global transform applied to every controller unless bypassed. @default null */
  transform?: Transform | null
  /** Sparse object map or array of per-controller transforms keyed by logical controller index (`0..controllerCount-1`). @default null */
  controllerTransforms?: Record<number, Transform | null> | Array<Transform | null> | null
  /** Shorthand to reverse physical SPI controller addressing order when `controllerOrder` is not provided. @default false */
  reverseControllerOrder?: boolean
  /**
   * Explicit permutation mapping logical controller index `c` to physical SPI chain slot `controllerOrder[c]`
   * (e.g., `[0, 1, 2, 3, 7, 6, 5, 4]` for a 2x4 serpentine grid). Takes precedence over `reverseControllerOrder`.
   * @default null
   */
  controllerOrder?: number[] | null
  /** Default built-in font name, compliant `oled-font-pack` font object, or pre-built font adapter. @default 'sinclair' */
  font?: BuiltInFontName | OledFont | Max7219FontAdapter | OledFontAdapter
}

/**
 * Per-call rendering options accepted by `set()`, `letter()`, `display()`, `scroll()`, and `Renderer`.
 */
export interface RenderOptions {
  /** Sends least-significant byte first (`Digit0` = byte 0) instead of MSB-first when `true`. @default false */
  lsbFirst?: boolean
  /** One-off local transform applied before per-controller and global transforms. @default null */
  transform?: Transform | null
  /** Skips the configured per-controller transform (`controllerTransforms[controller]`) when `true`. @default false */
  bypassControllerTransform?: boolean
  /** Skips the configured global module transform (`transform`) when `true`. @default false */
  bypassTransform?: boolean
  /** Optional per-call font override (built-in name, `oled-font-pack` object, or prebuilt font adapter). @default null */
  font?: BuiltInFontName | OledFont | Max7219FontAdapter | OledFontAdapter | null
}

/**
 * Options for `Max7219.prototype.display(text, options)`.
 */
export interface DisplayOptions extends RenderOptions {
  /** Starting character index within the input string (non-negative integer). @default 0 */
  start?: number
  /** Maximum number of characters to display (`-1` displays up to `controllerCount`). @default -1 */
  length?: number
}

/**
 * Options for `Max7219.prototype.scroll(textOrBoards, options)`.
 */
export interface ScrollOptions extends RenderOptions {
  /** Delay in milliseconds between scroll frames (non-negative finite number). @default 100 */
  speed?: number
  /** Continuously repeats when `true`, runs once when `false` (or `1`), or repeats `N` passes when given a positive integer. @default false */
  loop?: boolean | number
  /** Starts with a blank display so text enters smoothly from the edge. @default false */
  scrollIn?: boolean
  /** Scrolls content completely off the display when `true`, or stops once the trailing edge aligns flush with the display edge when `false`. @default true */
  scrollOut?: boolean
  /** Number of pixel columns shifted per frame (clamped to `[1, 8 * controllerCount]`; snaps final frame to exact end boundary when needed). @default 1 */
  scrollIncrement?: number
  /** Horizontal scroll direction across the display. @default 'left' */
  direction?: 'left' | 'right'
  /** Transform applied to each individual 8x8 character glyph or bitboard prior to concatenation. @default null */
  glyphTransform?: Transform | null
  /** Optional per-call font override for this scroll animation. @default null */
  font?: BuiltInFontName | OledFont | Max7219FontAdapter | OledFontAdapter | null
}

/**
 * Options for `Max7219.prototype.buildTextBoards(text, options)`.
 */
export interface BuildTextBoardsOptions {
  /** Optional transform applied to each individual 8x8 character glyph. @default null */
  glyphTransform?: Transform | null
  /** Optional per-call font override. @default null */
  font?: BuiltInFontName | OledFont | Max7219FontAdapter | OledFontAdapter | null
}

/**
 * Options passed to `new Renderer(max7219, controllerId, boards, options)`.
 */
export interface RendererOptions extends RenderOptions {
  /** Zero-based starting board offset within `boards` for phase-shifted animations. @default 0 */
  startIndex?: number
}

/**
 * Options passed to `new Animator(renderers, options)`.
 */
export interface AnimatorOptions {
  /** Positive finite frame duration in milliseconds between synchronized ticks. @default 500 */
  duration?: number
}

/**
 * MAX7219 hardware register address constants.
 */
export declare const Registers: Readonly<{
  /** No-Op register (`0x00`), used to pass data through daisy-chained controllers unchanged. */
  NoOp: 0x00
  /** Digit 0 / Row 0 LED data register (`0x01`). */
  Digit0: 0x01
  /** Digit 1 / Row 1 LED data register (`0x02`). */
  Digit1: 0x02
  /** Digit 2 / Row 2 LED data register (`0x03`). */
  Digit2: 0x03
  /** Digit 3 / Row 3 LED data register (`0x04`). */
  Digit3: 0x04
  /** Digit 4 / Row 4 LED data register (`0x05`). */
  Digit4: 0x05
  /** Digit 5 / Row 5 LED data register (`0x06`). */
  Digit5: 0x06
  /** Digit 6 / Row 6 LED data register (`0x07`). */
  Digit6: 0x07
  /** Digit 7 / Row 7 LED data register (`0x08`). */
  Digit7: 0x08
  /** Decode-Mode register (`0x09`; `0x00` = no-decode matrix mode). */
  DecodeMode: 0x09
  /** Display Intensity / brightness register (`0x0A`; values `0x00`–`0x0F`). */
  Intensity: 0x0a
  /** Scan-Limit register (`0x0B`; `0x07` = scan all 8 digits/rows). */
  ScanLimit: 0x0b
  /** Shutdown register (`0x0C`; `0x00` = shutdown mode, `0x01` = normal operation). */
  Shutdown: 0x0c
  /** Display-Test register (`0x0F`; `0x00` = normal operation, `0x01` = all LEDs full brightness). */
  DisplayTest: 0x0f
}>

/**
 * Retrieves the raw 8x8 bitmap font table for a built-in font name.
 *
 * @param fontName - Built-in font identifier (`'sinclair'`, `'cp437'`, `'lcd'`, `'ukr'`, or `'tiny'`).
 * @returns The 2D row-byte lookup table for the requested font.
 */
export declare function getFont(fontName: BuiltInFontName): BitmapFontTable

/**
 * Font adapter wrapping one of the built-in 8x8 bitmap font tables (`'sinclair'`, `'cp437'`, `'lcd'`, `'ukr'`, `'tiny'`).
 */
export declare class Max7219FontAdapter {
  /** Underlying 2D bitmap font table. */
  font: BitmapFontTable
  /** Creates a font adapter for the specified built-in font name. */
  constructor(fontName: BuiltInFontName)
  /** Returns the 8-byte row bitmap for a single character (defaults to space if unmapped). */
  getMatrix(letter: string): number[]
}

/**
 * Font adapter for `oled-font-pack` font objects (`width <= 8`, `height <= 8`),
 * supporting dynamic multi-character ligature merging (e.g. `'3.'`, `'4:'`) with internal caching
 * that leaves the input font object unmutated.
 */
export declare class OledFontAdapter {
  /** Underlying `oled-font-pack` font descriptor object. */
  font: OledFont
  /** Creates an adapter from a compliant `oled-font-pack` font object. */
  constructor(font: OledFont)
  /** Extracts an 8-byte row matrix for a single `lookup` key from an `oled-font-pack` font object. */
  static readMatrix(font: OledFont, key: string): number[]
  /** Returns the 8-byte row bitmap for a single character or merged multi-character ligature. */
  getMatrix(requested: string): number[]
}

/**
 * Instantiates the appropriate font adapter (`Max7219FontAdapter` for built-in font names,
 * or `OledFontAdapter` for `oled-font-pack` font objects), or returns an existing adapter unchanged.
 *
 * @param fontNameOrFont - Built-in font name, compliant `oled-font-pack` font object, or pre-built font adapter.
 * @returns Configured font adapter instance.
 */
export declare function createFontAdapter(
  fontNameOrFont: BuiltInFontName | OledFont | Max7219FontAdapter | OledFontAdapter
): Max7219FontAdapter | OledFontAdapter


/**
 * Normalizes any rotation angle (in multiples of `90` degrees, positive or negative) into `0 | 90 | 180 | 270`.
 *
 * @param rotate - Rotation angle in degrees (must be a multiple of `90`).
 * @returns Normalized clockwise rotation in `[0, 90, 180, 270]`.
 */
export declare function normalizeRotate(rotate: number): 0 | 90 | 180 | 270

/**
 * Immutable, pre-compiled 8x8 bitboard transformation pipeline created via `TransformBuilder` or `Transforms`.
 */
export declare class Transform {
  /** Applies this transformation pipeline to a 64-bit `bigint` bitboard in O(1) bitwise operations. */
  apply(bigInt: bigint): bigint
}

/**
 * Fluent builder for composing immutable `Transform` pipelines.
 */
export declare class TransformBuilder {
  /** Creates an empty `TransformBuilder` with no queued operations. */
  constructor()
  /** Clears all queued transformation steps from the builder. */
  reset(): this
  /** Queues a rotation by any multiple of `90` degrees (`0`, `90`, `180`, `270`, `-90`, etc.). */
  rotate(degrees: number): this
  /** Queues a `180°` rotation. */
  rotate180(): this
  /** Queues a `90°` clockwise rotation. */
  clockwise90(): this
  /** Queues a `180°` clockwise rotation. */
  clockwise180(): this
  /** Queues a `270°` clockwise (`90°` counter-clockwise) rotation. */
  clockwise270(): this
  /** Queues a `90°` counter-clockwise rotation. */
  counterClockwise90(): this
  /** Queues a `180°` counter-clockwise rotation. */
  counterClockwise180(): this
  /** Queues a `270°` counter-clockwise (`90°` clockwise) rotation. */
  counterClockwise270(): this
  /** Queues a vertical reflection (top-to-bottom across the horizontal axis). */
  flipVertical(): this
  /** Queues a horizontal reflection (left-to-right across the vertical axis). */
  flipHorizontal(): this
  /** Queues both horizontal and vertical reflections. */
  flipBoth(): this
  /** Compiles and returns a frozen, immutable `Transform` instance. */
  build(): Transform
}

/**
 * Frozen singleton `Transform` presets for common rotations and axis reflections.
 */
export declare const Transforms: Readonly<{
  /** Identity (no-op `0°`) transform. */
  identity: Transform
  /** `90°` clockwise rotation. */
  clockwise90: Transform
  /** Alias for `Transforms.clockwise90` (`90°` clockwise rotation). */
  rotate90: Transform
  /** `180°` rotation. */
  rotate180: Transform
  /** `90°` counter-clockwise (`270°` clockwise) rotation. */
  counterClockwise90: Transform
  /** Alias for `Transforms.counterClockwise90` (`270°` clockwise rotation). */
  rotate270: Transform
  /** Horizontal reflection (left-to-right across the vertical axis). */
  flipHorizontal: Transform
  /** Vertical reflection (top-to-bottom across the horizontal axis). */
  flipVertical: Transform
  /** Combined horizontal and vertical reflection (`180°` equivalent). */
  flipBoth: Transform
}>

/**
 * Low-level O(1) bitwise transformations, serializers/deserializers, and JSON helpers for 64-bit bitboards and 8x8 matrices.
 */
export declare namespace Bitboard8x8 {
  /** Transposes an 8x8 bitboard across its main diagonal. */
  function transposeBigInt(board: bigint): bigint
  /** Flips an 8x8 bitboard horizontally (left-to-right). */
  function flipHorizontalBigInt(board: bigint): bigint
  /** Flips an 8x8 bitboard vertically (top-to-bottom). */
  function flipVerticalBigInt(board: bigint): bigint
  /** Flips an 8x8 bitboard both horizontally and vertically. */
  function flipBothBigInt(board: bigint): bigint
  /** Rotates an 8x8 bitboard `90°` clockwise. */
  function rotate90ClockwiseBigInt(board: bigint): bigint
  /** Rotates an 8x8 bitboard `90°` counter-clockwise. */
  function rotate90CounterClockwiseBigInt(board: bigint): bigint
  /** Rotates an 8x8 bitboard `180°`. */
  function rotate180BigInt(board: bigint): bigint

  /** Returns a new 2D matrix flipped horizontally without mutating the input. */
  function flipHorizontalMatrix<T>(matrix: T[][]): T[][]
  /** Returns a new 2D matrix flipped vertically without mutating the input. */
  function flipVerticalMatrix<T>(matrix: T[][]): T[][]
  /** Returns a new 2D matrix flipped both horizontally and vertically without mutating the input. */
  function flipBothMatrix<T>(matrix: T[][]): T[][]
  /** Returns a new 2D matrix rotated `90°` clockwise without mutating the input. */
  function rotate90ClockwiseMatrix<T>(matrix: T[][]): T[][]
  /** Returns a new 2D matrix rotated `90°` counter-clockwise without mutating the input. */
  function rotate90CounterClockwiseMatrix<T>(matrix: T[][]): T[][]
  /** Returns a new 2D matrix rotated `180°` without mutating the input. */
  function rotate180Matrix<T>(matrix: T[][]): T[][]

  /** Packs 8 row numbers/strings into a 64-bit `bigint` (row 0 = LSB). */
  function rowsToBigInt(rows: Array<number | string>): bigint
  /** Packs 8 row numbers/strings into a 64-bit `bigint` (row 0 = MSB). */
  function rowsToBigIntMSB(rows: Array<number | string>): bigint
  /** Packs 8 8-bit binary strings into a 64-bit `bigint` (row 0 = LSB). */
  function binaryRowsToBigInt(rows: string[]): bigint
  /** Packs 8 8-bit binary strings into a 64-bit `bigint` (row 0 = MSB). */
  function binaryRowsToBigIntMSB(rows: string[]): bigint
  /** Packs 8 2-digit hex strings into a 64-bit `bigint` (row 0 = LSB). */
  function hexRowsToBigInt(rows: string[]): bigint
  /** Packs 8 2-digit hex strings into a 64-bit `bigint` (row 0 = MSB). */
  function hexRowsToBigIntMSB(rows: string[]): bigint
  /** Packs an 8x8 `0 | 1` matrix into a 64-bit `bigint` (row 0 = LSB). */
  function matrixToBigInt(matrix: Array<Array<0 | 1>>): bigint
  /** Packs an 8x8 `0 | 1` matrix into a 64-bit `bigint` (row 0 = MSB). */
  function matrixToBigIntMSB(matrix: Array<Array<0 | 1>>): bigint
  /** Packs an 8x8 boolean matrix into a 64-bit `bigint` (row 0 = LSB). */
  function booleanMatrixToBigInt(matrix: boolean[][]): bigint
  /** Packs an 8x8 boolean matrix into a 64-bit `bigint` (row 0 = MSB). */
  function booleanMatrixToBigIntMSB(matrix: boolean[][]): bigint
  /** Packs 8 heterogeneous row representations into a 64-bit `bigint` (row 0 = LSB). */
  function mixedRowsToBigInt(
    rows: Array<number | string | Array<0 | 1 | boolean>>,
    options?: { lenient?: boolean }
  ): bigint
  /** Packs 8 heterogeneous row representations into a 64-bit `bigint` (row 0 = MSB). */
  function mixedRowsToBigIntMSB(
    rows: Array<number | string | Array<0 | 1 | boolean>>,
    options?: { lenient?: boolean }
  ): bigint

  /** Unpacks a 64-bit `bigint` into 8 byte numbers (row 0 = LSB). */
  function bigIntToNumberRows(board: bigint): number[]
  /** Unpacks a 64-bit `bigint` into 8 byte numbers (row 0 = MSB). */
  function bigIntToNumberRowsMSB(board: bigint): number[]
  /** Unpacks a 64-bit `bigint` into 8 8-character binary strings (row 0 = LSB). */
  function bigIntToBinaryRows(board: bigint): string[]
  /** Unpacks a 64-bit `bigint` into 8 8-character binary strings (row 0 = MSB). */
  function bigIntToBinaryRowsMSB(board: bigint): string[]
  /** Unpacks a 64-bit `bigint` into 8 2-character hex strings (row 0 = LSB). */
  function bigIntToHexRows(board: bigint, uppercase?: boolean): string[]
  /** Unpacks a 64-bit `bigint` into 8 2-character hex strings (row 0 = MSB). */
  function bigIntToHexRowsMSB(board: bigint, uppercase?: boolean): string[]
  /** Unpacks a 64-bit `bigint` into an 8x8 `0 | 1` matrix (row 0 = LSB). */
  function bigIntToMatrix(board: bigint): Array<Array<0 | 1>>
  /** Unpacks a 64-bit `bigint` into an 8x8 `0 | 1` matrix (row 0 = MSB). */
  function bigIntToMatrixMSB(board: bigint): Array<Array<0 | 1>>
  /** Unpacks a 64-bit `bigint` into an 8x8 boolean matrix (row 0 = LSB). */
  function bigIntToBooleanMatrix(board: bigint): boolean[][]
  /** Unpacks a 64-bit `bigint` into an 8x8 boolean matrix (row 0 = MSB). */
  function bigIntToBooleanMatrixMSB(board: bigint): boolean[][]
  /** Converts a 64-bit `bigint` into an 8-element big-endian (MSB-first) byte array. */
  function bigInt64ToByteArrayMSB(num: bigint): number[]
  /** Converts a 64-bit `bigint` into an 8-element little-endian (LSB-first) byte array. */
  function bigInt64ToByteArrayLSB(num: bigint): number[]

  /** Auto-detects the format of any supported bitboard/matrix representation and parses it into a 64-bit `bigint`. */
  function detectAndParseBitboard(input: BitboardInput, options?: DetectOptions): DetectedBitboard
  /** Serializes data structures containing `bigint` bitboards into JSON with `'0x...'` hex formatting. */
  function stringifyBitboardJSON(data: unknown, space?: number | string): string
  /** Parses a JSON string and converts serialized bitboard fields back into `bigint` values. */
  function parseBitboardJSON(jsonString: string, options?: ParseJSONOptions): unknown
}

/**
 * Binds a `Max7219` driver instance, target `controllerId`, immutable `boards` sequence, and render options
 * while tracking an independent playback cursor for synchronized multi-controller animations.
 */
export declare class Renderer {
  /**
   * Creates a frame sequence renderer bound to a single logical controller.
   *
   * @param max7219 - `Max7219` driver instance exposing `.set()`.
   * @param controllerId - Non-negative integer target logical controller index.
   * @param boards - Non-empty array of 8x8 boards (`bigint`, hex strings, byte arrays, or 8x8 matrices).
   * @param options - Optional `startIndex` phase offset and `RenderOptions`.
   */
  constructor(
    max7219: Max7219DriverLike,
    controllerId: number,
    boards: BitboardInput[],
    options?: RendererOptions
  )

  /** Bound `Max7219` driver instance. */
  get max7219(): Max7219DriverLike
  /** Target zero-based logical controller index. */
  get controllerId(): number
  /** Frozen array of 8x8 bitboard frames in this sequence. */
  get boards(): readonly BitboardInput[]
  /** Zero-based starting frame offset within `boards`. */
  get startIndex(): number
  /** Defensive copy of the render options passed to `max7219.set()`. */
  get options(): RendererOptions
  /** Current zero-based playback frame index within `boards`. */
  get cursor(): number
  /** Number of unplayed frames remaining in a non-cycling pass (`playOnce()`). */
  get remaining(): number

  /** Resets `cursor` back to `startIndex` and `remaining` back to `boards.length`. */
  reset(): void
  /**
   * Renders the board at `cursor` via `max7219.set()` and advances `cursor`.
   *
   * @param cycle - Wraps continuously when `true`; decrements `remaining` and returns `false` once exhausted when `false`. @default true
   * @returns `true` if a frame was rendered, or `false` when `cycle` is `false` and all frames have been played.
   */
  step(cycle?: boolean): Promise<boolean>
}

/**
 * Synchronized animation clock that steps one or more `Renderer` instances in lockstep
 * while leaving unanimated daisy-chained controllers untouched (`NoOp` padded).
 */
export declare class Animator {
  /**
   * Creates a synchronized animation controller.
   *
   * @param renderers - Single `Renderer` or non-empty array of `Renderer` instances.
   * @param options - Optional frame `duration` configuration.
   */
  constructor(renderers: Renderer | Renderer[], options?: AnimatorOptions)

  /** Defensive copy of the attached `Renderer` instances. */
  get renderers(): Renderer[]
  /** Frame duration in milliseconds between synchronized ticks. */
  get duration(): number
  set duration(value: number)
  /** `true` while playback is active (`start()`, `resume()`, or `playOnce()`). */
  get isPlaying(): boolean

  /** Attaches another `Renderer` to the synchronized clock. */
  addRenderer(renderer: Renderer): this
  /** Detaches a `Renderer` from the synchronized clock (`true` if found and removed). */
  removeRenderer(renderer: Renderer): boolean
  /** Resets all attached renderers and starts continuous looping playback in lockstep. */
  start(): void
  /** Pauses playback on the current frames without resetting renderer cursors. */
  pause(): void
  /** Resumes a paused looping animation from each renderer's current cursor. */
  resume(): void
  /** Plays through all attached renderers once in lockstep and resolves when the longest sequence finishes. */
  playOnce(): Promise<void>
  /** Stops playback, clears any pending timer, and resolves any pending `playOnce()` Promise. */
  stop(): void
}

/**
 * Driver for daisy-chained 8x8 MAX7219 LED matrix displays over SPI using 64-bit `bigint` bitboards.
 */
export declare class Max7219 {
  /**
   * Initializes the SPI interface, controller buffers, controller ordering map, transforms, and font adapter.
   *
   * @param options - Configuration options for the MAX7219 display chain.
   */
  constructor(options?: Max7219MatrixOptions)

  /** Number of daisy-chained MAX7219 controllers configured at construction (read-only). */
  get controllerCount(): number
  /** Whether logical-to-physical SPI controller addressing order is reversed when `controllerOrder` is `null`. */
  get reverseControllerOrder(): boolean
  set reverseControllerOrder(value: boolean)
  /** Defensive copy of the explicit logical-to-physical SPI slot permutation array, or `null`. */
  get controllerOrder(): number[] | null
  set controllerOrder(value: number[] | null | undefined)
  /** Global transform applied to every controller unless bypassed. */
  get transform(): Transform | null
  set transform(value: Transform | null | undefined)
  /** Defensive copy of the per-controller transform array indexed by logical controller `[0..controllerCount-1]`. */
  get controllerTransforms(): Array<Transform | null>
  set controllerTransforms(
    value: Record<number, Transform | null> | Array<Transform | null> | null | undefined
  )
  /** Active font adapter used when no per-call `font` override is passed. */
  get fontAdapter(): Max7219FontAdapter | OledFontAdapter
  set fontAdapter(value: Max7219FontAdapter | OledFontAdapter)

  /**
   * Validates and updates the default font adapter from a built-in font name, an `oled-font-pack` font object,
   * or a pre-built font adapter instance.
   *
   * @param value - Built-in font name, `oled-font-pack` font object, or font adapter instance.
   */
  installFont(value: BuiltInFontName | OledFont | Max7219FontAdapter | OledFontAdapter): void

  /**
   * Clears all LEDs (`0x00`) across `Digit0`–`Digit7` on a specific controller or across all controllers.
   *
   * @param controller - Optional zero-based logical controller index. Omit to clear all controllers.
   */
  clear(controller?: number): Promise<void>

  /**
   * Toggles MAX7219 Display Test mode (all LEDs full brightness) across all controllers.
   *
   * @param enable - `true` to enable display test mode, `false` for normal operation.
   */
  displayTest(enable: boolean): Promise<void>
  /**
   * Toggles MAX7219 Display Test mode on a single targeted controller.
   *
   * @param controller - Zero-based logical controller index.
   * @param enable - `true` to enable display test mode, `false` for normal operation.
   */
  displayTest(controller: number, enable: boolean): Promise<void>

  /**
   * Enables or disables MAX7219 low-power shutdown mode across all controllers.
   *
   * @param enable - `true` to enter low-power shutdown (`0x00`), `false` for normal operation (`0x01`).
   */
  shutdown(enable: boolean): Promise<void>
  /**
   * Enables or disables MAX7219 low-power shutdown mode on a single targeted controller.
   *
   * @param controller - Zero-based logical controller index.
   * @param enable - `true` to enter low-power shutdown (`0x00`), `false` for normal operation (`0x01`).
   */
  shutdown(controller: number, enable: boolean): Promise<void>

  /**
   * Resets a specific controller (or all controllers) to scan limit `7`, no-decode matrix mode,
   * cleared display, intensity `3`, and active normal operation.
   *
   * @param controller - Optional zero-based logical controller index. Omit to reset all controllers.
   */
  reset(controller?: number): Promise<void>

  /**
   * Sets LED brightness intensity (`0`–`15`) across all controllers.
   *
   * @param intensity - Integer brightness level between `0` and `15` inclusive.
   */
  setIntensity(intensity: number): Promise<void>
  /**
   * Sets LED brightness intensity (`0`–`15`) on a single targeted controller.
   *
   * @param controller - Zero-based logical controller index.
   * @param intensity - Integer brightness level between `0` and `15` inclusive.
   */
  setIntensity(controller: number, intensity: number): Promise<void>

  /**
   * Converts a text string into an array of 64-bit `bigint` bitboards using the active font adapter
   * (or optional per-call `font`), with optional per-glyph `glyphTransform` applied.
   *
   * @param text - Text string to convert into bitboards.
   * @param options - Optional glyph transform and font override.
   * @returns Array of 64-bit `bigint` bitboards.
   */
  buildTextBoards(text: string, options?: BuildTextBoardsOptions): bigint[]

  /**
   * Smoothly scrolls a text string or array of 64-bit bitboards/matrices horizontally across all daisy-chained controllers
   * using batched SPI frame writes and automatic pass-0 frame memoization when `loop` is `true` or `> 1`.
   *
   * @param textOrBoards - Text message or array of 64-bit bitboards/matrices to scroll.
   * @param options - Scroll speed, direction, `scrollIn`/`scrollOut` padding, loop count, font, and transform options.
   */
  scroll(textOrBoards: string | BitboardInput[], options?: ScrollOptions): Promise<void>

  /**
   * Renders a single character, finite number (coerced to string), or multi-character `oled-font-pack` ligature
   * onto a specific controller.
   *
   * @param controller - Zero-based logical controller index.
   * @param letter - Character, finite number, or multi-character ligature string to render.
   * @param options - Transform, font override, and byte-order options.
   */
  letter(controller: number, letter: string | number, options?: RenderOptions): Promise<void>

  /**
   * Displays a static substring across the available controllers, padding unused trailing controllers with spaces.
   *
   * @param text - Source text to display.
   * @param options - Substring `start`/`length` slice and rendering options.
   */
  display(text: string, options?: DisplayOptions): Promise<void>
  /**
   * Displays a static substring across the available controllers using legacy positional arguments.
   *
   * @param text - Source text to display.
   * @param start - Starting character index within `text`. @default 0
   * @param lengthOrOptions - Maximum characters to display (`-1` for no limit) or rendering options object. @default -1
   * @param options - Rendering options when positional `start` and `length` are passed.
   */
  display(
    text: string,
    start?: number,
    lengthOrOptions?: number | RenderOptions,
    options?: RenderOptions
  ): Promise<void>

  /**
   * Parses, runs through the transform pipeline, and writes a 64-bit bitboard or matrix representation to a specific controller.
   *
   * @param controller - Zero-based logical controller index.
   * @param bigIntOrOther - 64-bit `bigint`, 16-digit hex string, 8-row byte/hex/binary array, or 8x8 matrix.
   * @param options - Transform pipeline overrides and byte ordering options.
   */
  set(controller: number, bigIntOrOther: BitboardInput, options?: RenderOptions): Promise<void>

  /**
   * Returns a blank 8-byte zero-filled matrix array (`[0, 0, 0, 0, 0, 0, 0, 0]`).
   */
  static emptyMatrix(): number[]
  /**
   * Returns a blank 64-bit unsigned zero bitboard (`0x0000000000000000n`).
   */
  static emptyMatrixBigInt(): bigint

  /**
   * Converts a 64-bit `bigint` or any supported serialized matrix format into a `bigint` bitboard.
   *
   * @param bigIntOrOther - Input bitboard representation.
   */
  static convertToBigInt(bigIntOrOther: BitboardInput): bigint

  /**
   * Instantiates the appropriate font adapter (`Max7219FontAdapter` for built-in font names,
   * or `OledFontAdapter` for `oled-font-pack` font objects), or returns an existing adapter unchanged.
   *
   * @param fontNameOrFont - Built-in font name, compliant `oled-font-pack` font object, or pre-built font adapter.
   */
  static createFontAdapter(
    fontNameOrFont: BuiltInFontName | OledFont | Max7219FontAdapter | OledFontAdapter
  ): Max7219FontAdapter | OledFontAdapter
}
