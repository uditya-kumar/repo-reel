# Scene patterns (read this instead of the last reel's scenes)

Short, working shapes for the moves almost every reel has, taken from the clean-verified 60rscode build (2026-12-13).
API.md says what each helper takes (`node scripts/api.mjs --show name1,name2` prints just those, with opts and ids);
this file shows how they fit together. Open a past reel's scene only for a move that isn't here.

## 0. Before the first scene

- **The storyboard's drawing code is the source of every object** (WORKFLOW.md 6.0): a carried object is one exported piece of
  `storyboard/make-storyboard.cjs`, and both scenes draw it with the same call. The shared modules below are only for motion
  numbers and for objects the storyboard builds with the kit's helpers.
- **Write the shared modules first.** List the joins in `direction.md`'s join table: every object that is carried across a
  cut (a window, a header, a panel, a set of lanes) gets one builder in `scripts/scenes/_<name>.cjs` and one set of numbers
  in `_plan.cjs`, used by both scenes, so the receiving scene opens on the exact last frame. Extracting them after the
  scenes are written costs a rewrite.
- A reel-own helper module (`scripts/lib/<slug>.cjs`) holds the reel's objects (plates, tags, faces, the screenshot frame);
  it wraps `lit.cjs` / `light.cjs` and is required as `require("../lib/<slug>.cjs")(L)`.
- **Reserved ids:** the kit already writes `${p}-cam` (the scene camera). Name your own camera layer `${p}-cv`.
  Every id is prefixed with `s.p`; a duplicate id fails the build.

## 1. Plan with every scene at rest (joins built inside the scenes)

```js
// scripts/scenes/_plan.cjs
const L = require("../lib/reel-lib.cjs");
const timing = require("../../script/timing.json");
const rest = { s: 1, x: 0, y: 0 };
const KEYS = ["hook", "twist", "meet", /* ... */ "cta"];
const P = L.plan(timing, { camEnd: Object.fromEntries(KEYS.map((k) => [k, rest])), R: {}, hands: {}, holds: [], snap: false });
// shared geometry, one const per carried object (who uses it in the comment)
const WF = { x: 140, y: 520, w: 800, h: 600, park: { x: 500, y: 240, k: 0.55 } };   // 01-03 the window
module.exports = { ...P, rest, WF };
```

## 2. Scene skeleton

With the storyboard's pieces (every reel; the loader's functions are in the header of `scripts/lib/board.cjs`):

```js
module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;
  const html = Y("win", SB.win()) + Y("cap", SB.capFrame(58, 270, 964, 542), { hidden: true });
  B.ft("win", { y: -860 }, { y: 0 }, 16.1, 0.27)     // H36   reel seconds; at rest = the storyboard frame
    .on("cap", 16.55);                               // H37
  return B.done(html);
};
```

The plain form, for what the helpers below need (`B.raw()` takes the same lines):

```js
// <id>: "<the line>"   In: <the last frame of the scene before>. "<word>": <what happens>. ...
module.exports = (L, s) => {
  const P = require("./_plan.cjs"), X = require("../lib/<slug>.cjs")(L), M = X.M;
  const r2 = L.r2, p = s.p, at = s.at;
  const tA = at("Meet"), tB = at("code"), tC = at("VS", 2);     // cue words exactly as script/cues.md lists them
  const html = M.ground(`${p}-g`, "dark", { cy: 760 }) +
    `<div id="${p}-cv" data-layout-allow-overlap style="position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:540px 790px">` +
    /* objects */ `</div>`;
  const anim = `
      gsap.set("#${p}-tag", { opacity: 0 });            // start states first
      // H27 "Meet": ...                                   // every hit's tween carries its id (verify's coverage)
      bpop("#${p}-tag", ${r2(tA)});`;
  return { lift: 0, cam: P.cam("<key>"), fade: false, svg: "", html, anim };
};
```

## 3. Grounds (lit tier) and caption colour

- Dark to light on a word: put the studio over the dark, hidden, and switch it on. Return `capLight` from that time on.
```js
const html = M.ground(`${p}-g0`, "dark", { cy: 760 }) + M.ground(`${p}-g`, "studio", { hidden: true, floor: 1180 }) + ...;
anim: `${M.groundSwitch(`${p}-g`, tMeet)}`
return { ..., capLight: [[r2(tMeet + 0.07), s.dur]] };     // or capLight: true for a scene that is light throughout
```
- **Light to dark:** the dark ground is see-through, so switching it on over the studio does nothing. Put the dark under
  the studio and fade the studio out: `M.ground(dark) + M.ground(studio)` then `${M.groundOut(`${p}-gs`, t)}`.
- Engraving or small type on a light material (steel, aluminium, paper) needs `on: "light"` (`M.engrave(..., { on: "light" })`),
  or the contrast check fails.

## 4. A drop that lands with dust (the house drop; mass objects only)

```js
const html = ... + X.dustC(`${p}-d0`, cx, contactY, footprintW, X.GREY);   // or L.dust(id, cx, y, w)
anim: `${L.dropDust(`#${p}-tile`, `${p}-d0`, tContact, { mass: "light", dy: 120, sq: 0.05 })}
       ${L.dropDust(`#${p}-shot`, `${p}-d1`, tCode, { mass: "medium", dy: 300, p, kick: 2 })}`   // kick needs p
```
`tContact` is the CONTACT frame on the word, not the start of the fall. A screenshot frame drops with `L.frameDrop`; two
screenshots swap with `L.frameSwap` (move the frames, never the picture inside one).

## 5. Light replica window with the cursor doing the click

```js
const F = require("../lib/light.cjs")(L, { acc: COL.product });
const panel = F.win(`${p}-pn`, 80, 330, 860, 880, "EXTENSIONS", contents, { logo: "assets/logos/<product>-icon.png", attr: "data-layout-allow-overlap" });
const html = ... + panel + F.cursorSvg(`${p}-cu`);           // the cursor is the LAST layer
anim: `
  ${F.clicks(`${p}-cu`, [startX, startY], [[x, y, tPress]], tLeave)}            // arc in, rest, press, ripple
  tl.fromTo("#${p}-pn", { opacity: 0, scale: 0.06 }, { opacity: 1, scale: 1, duration: 0.37, ease: E.out,
    transformOrigin: "${x - 80}px ${y - 330}px", immediateRender: false }, ${r2(tOpen)});   // grows out of what was clicked
  tl.fromTo("#${p}-pn-c", { opacity: 0 }, { opacity: 1, duration: 0.13, immediateRender: false }, ${r2(tOpen + 0.24)});
  ${badges.map((b, i) => `bpop("${b}", ${r2(tStill + [0, 0.2, 0.37, 0.5][i])}, { d: 0.2 });`).join(" ")}`   // accelerating run
```
Rows: icon tile + name + one grey sub-line + `F.badge(id, x, y, "Enabled", "green", { check: true })`. Text that holds
spaces needs `white-space:pre`.

## 6. Counters and stopwatches

`count(sel, from, to, a, b, { dec, prefix, suffix })` (a, b = start and end time) writes `textContent` while it runs. Before it starts, a counter
shows whatever its html says, so set the resting text explicitly on the first frame:
`tl.set("#${p}-sw", { textContent: "0.0" }, 0.01);`

## 7. The CTA

```js
// 09-cta.cjs: the kit's default comment CTA, nothing added (memory: CTA kit default only)
module.exports = (L, s, reel) => L.ctaScene(s, { url: reel.url, ...(reel.cta || {}) });
```
`lines.mjs` writes `reel.json` → `cta.keyword` from the `Comment "KEYWORD"` line, so it never has to be parsed again.

## 8. Fix loop

`node scripts/build-scenes.cjs` after each scene or two (fast), then one `verify.mjs . --dense --cuts --small` when all
scenes build. Then the fix loop (WORKFLOW.md 7.0), in a fresh session: verify lists every blocking problem of the round
at once (coverage → lines, each finding with the text it's on, `src:` lines, the known fix, `⟳` when a fix didn't hold).
Put every fix of the round in one `.patch` (OLD/NEW blocks, written with the Write tool) and run
`node ~/.claude/skills/repo-reel/scripts/patch.mjs . --verify`: it applies them all, re-checks, snapshots only the scenes whose source changed and
stacks them into one `snaps/round.jpg`. Write a scene once; after that Edit or patch it, never rewrite it whole.
