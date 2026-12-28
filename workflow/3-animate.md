# Phase 3: animate, check, thumbnail

In: an approved storyboard. Out: a clean Studio preview, then the cover and the render commands. The pictures are done; this phase only decides how one becomes the next.

## Steps
1. **Read** the frames and pieces in `storyboard/make-storyboard.cjs` (the page's sheets are `storyboard/_sheet-N.jpg`), the hit list in `direction.md`, and `DESIGN.md` 0 and 7. For the scene form, `references/examples/obslite/scenes/01-hook.cjs` and one more.
2. **Write the scenes,** one file each: `scripts/scenes/NN-<id>.cjs` (`node scripts/build-scenes.cjs` lists the names). No file for the CTA: the kit's is used.
3. `node $S/verify.mjs $P --dense --cuts` once, when all scenes exist. It builds, checks the hits, runs the strict check, then makes the sheets `snaps/dense/` and `snaps/cuts/`.
4. `node $S/compare.mjs $P`: each storyboard frame beside the reel at that second (`snaps/compare/pairs-N.jpg`). They must match, except where the user asked for a change.
5. **Fix rounds** (below) until verify is clean: 0 errors, 0 warnings.
6. **Sound:** `node $S/sfx.mjs $P` once the motion is settled (below).
7. **Preview:** from `$P`, `npx --yes hyperframes@0.8.156 preview --background`, then `preview --status` for the address. Give the user the URL and a short list: what you'd still change and why, and what differs from the storyboard. **Wait.** They reply with changes; make them, and re-check only what changed.
8. **Thumbnail** when the preview is approved or they ask (below).
9. **Tidy, then the render commands** when they're ready (below). Never render.

## A scene
```js
// Hook. "Looks like OBS, seventy times smaller"
module.exports = (L, s, reel) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;       // SB = the storyboard's pieces and the kit's
  const html =
    Y("slab", SB.slab()) +                                          // one layer per thing that moves; later = in front
    Y("dust", SB.dust(540, 1140, 900), { hidden: true }) +
    Y("cap", SB.capFrame(90, 500, 900, 630), { hidden: true });
  B.drop("slab", "dust", 0.13, [540, 1130], { dy: 240, kick: 5 });  // H02
  B.on("cap", 2.24).ft("cap", { opacity: 0 }, { opacity: 1 }, 2.24, 0.13);          // H07
  B.morph("cap", SB.capFrame(90, 500, 900, 630), SB.capFrame(521, 751, 128, 128), 2.62, 0.18);   // H08
  return B.done(html);
};
```
**All times are reel seconds; ids are written without the scene's prefix.** At rest a layer is the storyboard's frame: animate from an offset to `{ x: 0, y: 0 }`, or away from it.

| Call | Does |
|---|---|
| `Y(name, html, { hidden, css })` | a full-frame layer |
| `B.one(html, "div", name)` / `B.tag(html, "div", name)` | an id for the first / for every such element in a piece (`name0`, `name1` …) |
| `B.set(sel, vars)` | the start state (also `transformOrigin: "540px 1130px"`, in frame px) |
| `B.on(sel, at)` `B.off(sel, at)` `B.at(sel, vars, at)` | show, hide, set at a time |
| `B.ft(sel, from, to, at, dur, ease)` | one tween; ease `power3.out` if left out |
| `B.run("enter", sel, at, { … })` | a move-list helper (`node $S/api.mjs --show enter,exit,whipOff`) |
| `B.drop(sel, dustSel, tc, [cx, baseY], { dy, kick, sq })` | a fall that touches down at `tc`, with dust |
| `B.morph(sel, pieceA, pieceB, at, dur, ease)` | an svg piece from one drawing to the other |
| `B.count(sel, from, to, at, dur, suffix)` | a running number |
| `B.raw(line)` | any timeline line; times there are scene seconds, `B.t(reelSecond)` converts |
| `B.done(html, { capLight, cam, boxes })` | the return value |

`sel` = a layer or part name, `"cells > div"` inside a layer, or a raw `.class`.

- **Every hit gets its id in a comment** on the line that builds it (`// H07`). Built differently? One line in `direction-deviations.md`: `H07 — what was built instead, and why`.
- **A cut that carries something:** the last state of scene A is the first state of scene B: the same pieces at the same place, no fade.
- Two tweens on the same property of the same layer must not overlap in time. A piece with its own css `transform` goes inside a layer; move the layer.
- Something is wrong *in a picture*? Change the piece in `make-storyboard.cjs`; the scene follows.
- **One clock** for an object that is redrawn as it moves (a turning cube, a stopwatch): see "One clock" in `references/pieces/README.md`.
- Raw scenes may use `L.` and `lit.cjs` / `light.cjs` builders with their own ids (`F.clicks`, `M.sheen`, `L.frameSwap`): build ids with `B.p`, and pass the anim string to `B.raw()`.

## Fix rounds
Verify lists every blocking problem at once, with the text it is on, the source line and the known fix (also in `snaps/findings.json`). Fix the whole list in one go:
1. Write `$P/.patch` with the Write tool:
   ```
   @@ scripts/scenes/03-meet.cjs
   <<<<<<< OLD
   exact text (must occur once; "<<<<<<< OLD all" = every place)
   =======
   new text
   >>>>>>> NEW
   ```
2. `node $S/patch.mjs $P --verify`. It applies all blocks or none, checks again, and snapshots only the scenes that changed into one picture, `snaps/round.jpg`. Add `--cuts` to see their cuts.

`⟳ round N` on a finding means the last fix didn't work: look for the cause. A second full `--dense` pass isn't needed. To look at certain seconds: `node $S/look.mjs $P 1.2,3.4` (`--wide` for detail) → `snaps/look.jpg`; don't call `hyperframes snapshot` by hand, it leaves its frames in the project. If the session has grown long, do the rounds in a fresh one: the project, the verify output and `direction-deviations.md` are enough. "I verify it myself" from the user means no snapshots and no checks: build and stop.

## Sound effects
The direction's ```` ```sfx ```` block is the cue list. Once the motion is settled, `node $S/sfx.mjs $P`: it makes `script/sfx.cjs` from the block, builds the track, puts it in `index.html` and prints every peak.
- It names the hits that were **built at another time** than planned. Correct those cues in `script/sfx.cjs` in one edit, run it again, done: two or three calls in all.
- **Sound needs no verify, no snapshot and no level measuring:** the pictures didn't change, and levels and the dip under the voice are fixed in the script. Never write another generator or an ffmpeg check.
- When motion moves in a fix round, move its cue in the same `.patch`, then run `sfx.mjs`.
- No block (an older brief)? Write one from the hit list and the scenes (sounds and syntax: `node $S/sfx.mjs --list`), then run it.
- Music silences live in the cue list too (`S.silence(from, to)`); never edit `timing.json` for them. An audio rebuild keeps all of it. If the voice changed, `--redo` makes the cues again from the direction.
- You can't hear it: ask the user to listen, on a phone. "No sound effects" from the user: skip this.

## Thumbnail
`node $S/thumbnail.mjs $P` puts `thumbnail/template.txt` in the project the first time. Fill in its `T`, `IMG` and `hero()`, run it again, look at `thumbnail/preview.png` once. Top to bottom:
1. **Text:** one or two short lines saying what it is ("SCREEN / RECORDER"), Inter 800, white capitals, 144–200 px, about 10 letters a line.
2. **One lime pill** right under it with the difference ("70× SMALLER THAN OBS"), 82 px, true and said in the reel.
3. **The image:** the product itself, 900–1000 px wide, from y ≈ 870 to 1620 at the lowest. One object may stand in front at its lower right.
4. **A size tag** (`T.tag`) only when the size is a highlight; else `null`.
5. **The glow** in the product's own colour, deep enough for white text.

Everything that matters stays inside y 285–1635 (the profile grid's crop).

## Render commands (for the user, in cmd)
First, once the preview and the cover are approved, `node $S/tidy.mjs $P --final`: it removes the review pictures, Studio's caches and the logos and captures nothing uses. It lists other unused files; ask the user about those. Never run it on a reel that is already finished. Then give them:
```
cd /d <full path of the project>
npx --yes hyperframes@0.8.156 render --workers 1 --fps 30 --quality standard --output renders/<slug>.mp4
```
Then `npx --yes hyperframes@0.8.156 preview --stop` when they're done with the Studio. The reel is then finished and frozen.
