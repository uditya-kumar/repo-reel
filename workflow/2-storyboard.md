# Phase 2: direction and storyboard

In: the project from phase 1. Out: `direction.md`, `script/hits.json`, and an approved `storyboard/make-storyboard.cjs` whose drawing code the scenes will import. This is the creative phase: spend your effort on the idea and on the drawing.

## Steps
1. **Direction.** If `$P/direction.md` is missing, run `/reel-direction` on the project first (it reads the voice timings and the assets, and writes the shots and the hit list). Don't storyboard without one unless the user says so.
2. **Read:** `DESIGN.md`, `direction.md`, `research/assets.md`, `script/cues.md`. Look at the assets you will use, at one or two sheets in `references/style/`, and at `references/examples/obslite/sheet-1.jpg`. Skim the drawing pieces at the top of `kit/API.md`. The direction is normally made in this same session: don't open again what this chat already holds (`direction.md`, the word times, the screenshots).
3. **Caption keywords:** one per sentence in `script/reel.json` → `captions.keywords`, each with its concept's `col` (DESIGN.md 8), then `node $S/captions.mjs $P`. The storyboard draws the captions from that file.
4. **Draw** `storyboard/make-storyboard.cjs` (the starter is there; how to below).
5. **Check:** `node $S/storyboard.mjs $P`. It writes the page, checks it and makes labelled sheets (`storyboard/_sheet-N.jpg`). Look at them with DESIGN.md 9, fix in one go, and re-check only those frames: `--at 1.8,2.9` (`--big` to judge the drawing).
6. **Show it:** `node $S/storyboard.mjs $P --at <any second> --open` opens the page for the user (click a frame to enlarge, "Play voice" to read along). Give the path, one line per scene, and what is new in this reel. **Wait for their OK.**
7. **Their changes** go into the same file: Edit only the pieces they name, then `--at` those frames. When the user edited the file themselves, read the change and keep it.
8. Approved: stop with "Next: a fresh session with `/repo-reel <folder>` to animate it."

## How the file is built
Order: identity colours, pieces, `GROUNDS`, `SC` (the frames), exports. `references/examples/obslite/make-storyboard.cjs` is a finished one.

```js
const B = require("./storyboard-lib.cjs");            // art.cjs pieces, L, M (lit), B.light(colours), B.cta(state)
const { txt, svg, tile, headline, dust, GROUND, cta } = B;
const COL = { product: "#2f57cf", rival: "#5c5f67" };

const slab = (o = {}) => …;                             // pieces: plain html/svg strings in reel px
const GROUNDS = [{ from: 0, css: GROUND.haze(COL.product) }, { from: 5.2, fade: 0.3, css: GROUND.dark() }];
const SC = [
  { id: "hook", join: "the tile is carried into the app window", f: [
    { t: 0.13, hits: ["H01", "H02"], title: "The slab lands", what: "One or two sentences on what moves.", sfx: "Deep thud",
      art: headline("LOOKS LIKE OBS.", "70× SMALLER.") + slab() + dust(540, 1140, 900), arrows: ["M540 420V486"] } ] },
  …
  { id: "cta", f: [{ t: 22.6, hits: ["H49"], title: "Comment", art: cta("before") }, { t: 23.8, hits: ["H52"], title: "The click", art: cta("after") }] },
];
const { FRAMES, DEFS, CSS, write } = B.book({ title: "…", lead: "The reel's one idea.", SC, GROUNDS, DEFS: "" });
module.exports = { COL, slab, FRAMES, GROUNDS, DEFS, CSS };   // every piece a scene needs, by name
if (require.main === module) write();
```

- `t` is in reel seconds. Draw one frame per key moment: about one per second of reel, more where the picture turns over, always the hook's first frame, the poster frame, the climax, and each side of a cut that carries something. Every hit of `hits.json` belongs to a frame (the script lists the ones that don't).
- **A frame is a sum of pieces.** What moves on its own later is its own piece (a mark on a slab, one line of text, a shadow), so the scene can take it as a layer. What crosses a cut is one piece that both scenes use.
- **Parameters for states:** `slab({ mark: .35 })`, `menu("press")`, `sign(y, on)`: one function, the same markup in the same order, so motion can go from one state to the next.
- A frame shows the picture at that very second: falling things in the air, a half-drawn line half drawn.
- Art goes in the field (x 40–1040, y 170–1305). Images are written `../assets/…`; shared gradients, filters and symbols go into `DEFS`.
- The same image file twice in one scene: draw the second as a css `background`.
- Pink `arrows` (svg paths) are notes for people and never reach the reel.
- The CTA is `cta("before")` and `cta("after")`, nothing added.
- `B.box / txt / svg / metal / tile / monitor / phone / shot …` save typing; the reel's own objects you draw yourself. See how a comparable one is built with `node $S/api.mjs --show cube,stopwatch,chip --src`; `references/pieces/sheet.jpg` shows them all.
- The page is `storyboard.htm`. Never write an `.html` in the project: HyperFrames checks every one as a video.
