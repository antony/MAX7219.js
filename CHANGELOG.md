# Changelog

## v3.0.0 2026-12-28

- Internal engine updated to use 64 bit BigInt arrays for transformation and display.
- Rotation default for displays changed from 90 degrees to 0 degrees (Fonts are still render column-ordered)
- Legacy transformations replaced with static Transforms along with a `TransformBuilder`.
- Transforms can be applied 'globally', per-controller (Max7219 chip) or at the operation level.  When applied at the operation level, optional boolean flags can be passed to override the invocation of per-controller or global transforms.
- Configuration option `reverseDisplayOrdering` has been renamed to `reverseControllerOrder`. For example, default `controllerOrder` of  [0,1,2,3] becomes [3,2,1,0].
- Configuration option `reverseControllerOrder` remains available as a convenience.  However, if the advanced Configuration option of `controllerOrder` is specified, the value supplied will override any value for  `reverseControllerOrder`. 
- Scroll method updated to support boolean `scrollIn` and `scrollOut` options along with a string `direction` option with allowed values of *`left` and `right` direction options.
- Added `Renderer` and `Animator` classes for synchronized multi-controller animations on a shared clock without affecting unanimated daisy-chained controllers.
- Replaced `font` property setter with `fontAdapter` getter/setter and `installFont()` method supporting built-in font names, `oled-font-pack` objects, and pre-built adapter instances.  
- Bitboard 8x8 utilities included here to support manipulation of BigInt arrays as well as transcoding to/from JSON.
- Folder `docs` updated to support glyph generation to clipboard with corrected output.  Supports 90 degree rotation (CW and CCW),  invert and clear operations, LED color selection, and a checkbox option to transform exported output by 90 degrees CCW. (Useful for 4x1 or 8x1 matrices purchased from Amazon and other vendors).
- Secondary folder `docs-2026-editor` provided with an editor inspired by the Arduino LED Matrix editor (https://xantorohara.github.io/led-matrix-editor).
- New examples for sample clock using 4 matrix display provided  (2 Versions - Version 1 using set() and Version 2 using a custom OLED font).
- Multiple `scroll` examples updated/added to illustrate left/right scrolling with no scrollIn/scrollOut.
- Example `sprites` added to illustrate mixing of sprites and text in  a scroll.
- The `crypto` example will no longer function without the user obtaining an api key for use and updating the example.

## v2.1.0 2021-05-30

- Support for External Oled fonts plus performance optimizations for internal matrix operations. 

- Update readme.md with latest scroll() options.

- Optimization of matrix handling where bytes are not expanded to bit arrays.  This was accomplished using algorithms from Hacker's Delight 2002.

- Remove ability to specify transform externally.  Add new FontAdapters that allow use of Oled Fonts passed in as font option in constructor.

- Remove ability to specify transform externally.  Add FontAdapters to support the use of external oled-font-pack fonts (font must have width and height <=8 pixels)

- Update readme with Antony's comments from master

- Update package.json

  Co-authored-by: Antony Jones <ant@enzy.org>