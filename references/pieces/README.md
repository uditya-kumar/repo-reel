# Showpieces

`sheet.jpg` shows them, `showpieces.cjs` draws them. Print one with `node $S/api.mjs --show cube --src`, copy it into your `make-storyboard.cjs` and bend it to your subject.

| Piece | Built with | Stood for |
|---|---|---|
| `cube` + `cam3`, `cuboid`, `voxels`, `sprite` | a small perspective camera in svg: turns for real, edges draw up, glass faces, a glow behind each line | a sandbox round a pixel mascot |
| `chip` | one side's pins and traces drawn once and rotated four times, a lit copy blurred under the traces, grain over the epoxy | the system core waking up |
| `padlock` | steel gradient, a printed word, a lamp | "no root needed" |
| `stopwatch` | chrome gradient rings, knurled crown, real dial and sub-dial | one benchmark, running |
| `folder` | a back, paper, and a cover hinged at its bottom edge | the product's file manager |
| `steelRow` | brushed face over a side, a coloured edge | list entries as real things, stacked to true scale |
| `steelNumber` | five offset copies under a chrome gradient | the number of the reel |
| `coin` | conic light over rings | a language, a token, a star |

The bottom row of the sheet is the kit's own `art.cjs`: headline, monitor, phone, tag, tile, logoTile, metal.

## One clock: objects that are redrawn as they move
A layer that only moves, scales or turns flat uses `B.ft`. An object that must be *redrawn* (a turning cube, running hands, a bar that fills in steps) gets one function of time, driven by one linear tween, so any seek gives the same picture:

```js
// in the scene: precompute the drawings at 15 a second, show the one for the time
const N = Math.round((t1 - t0) * 15), at = (i) => t0 + i / 15;
const html = Array.from({ length: N }, (_, i) => Y("cube" + i, SB.cube(540, 1060, yaw(at(i)), rise(at(i)), PUR), { hidden: true })).join("");
for (let i = 0; i < N; i++) { B.on("cube" + i, at(i)); if (i < N - 1) B.off("cube" + i, at(i + 1)); }
```
`yaw(t)` and `rise(t)` are plain functions of reel seconds. Their value at a storyboard time must equal the storyboard's. svg ids repeat in each drawing: put the gradients and filters into `DEFS` once and leave them out of the piece. Up to about 30 drawings is fine; for more, send the drawing function into the page (`B.raw("const draw = " + fn.toString())`) and call it from the `onUpdate` of one `tl.fromTo(clock, …)`.
