# DESIGN.md: how a reel looks and moves

The look is a **lit world**: big real objects in light, on a near-black ground, one at a time, with a plain headline over the hook. See it before you draw: `references/style/*.jpg` (four finished reels, 16 frames each) and `references/examples/obslite/sheet-1.jpg`, `sheet-2.jpg`.

- **The core rules (0.1) hold in every reel.** Nothing overrides them.
- **`direction.md` decides everything else** for its reel: metaphor, objects, colours, grounds, camera, cuts. This file is the default where it says nothing.
- **The idea is open.** The references show the level of finish, not a menu. Every reel gets its own objects and its own metaphor.

**Contents:** 0 Core rules and move list · 1 The look · 2 Colour · 3 Type · 4 Frame and grounds · 5 Objects (5.7 screenshots, 5.9 app UI, 5.10 materials and light) · 6 Scenes (6.0 opening, 6.1 CTA) · 7 Motion · 8 Captions · 9 Checklist

## 0. Core rules and the move list

### 0.1 Core rules (every reel; `direction.md` can't change these)
1. **One subject per beat.** Each beat shows the one thing its line is about. Everything else has left, is dimmed or is out of focus.
2. **Something changes every 0.5–0.8 s:** an object arrives or leaves, a move, a push-in, a value swap, a cut.
3. **No frame stays still longer than about 1.2 s.** The one exception is a **hold** on a key number or the climax, up to about 2 s, while the captions keep the frame alive. `verify.mjs --still` warns on longer stretches.
4. **Moves come from the move list (0.2)** at its timings. A beat that needs another move may add one, at the same pace.
5. **The hook's main object is on screen by 0.5 s,** with its headline (6.0). `verify.mjs` fails a sparse opening.
6. **A dropped object lands with white dust and no bounce** (7 "Drop dust").
7. **The last scene is the kit's CTA with nothing added** (6.1).

### 0.2 The move list (shared with reel-direction; both copies are identical)

<!-- move-list:start (keep identical to reel-direction references/move-list.md) -->
| Move | Time | Ease | What it does |
|---|---|---|---|
| **enter** | 0.2–0.3 s (6–9 f) | out | The default arrival: rise, slide or wipe in with a short blur, sharp at rest. List rows stagger 0.06 s (2 f). |
| **exit** | 0.13–0.2 s (4–6 f) | in | Leaves with motion blur, accelerating away. It overlaps the next entrance, so no beat is ever empty. |
| **pop** | 0.2 s (6 f) | out | Tags, chips, checks and badges: scale 0.6 → 1 with opacity, on the word. No overshoot. |
| **swap** | 0.2–0.25 s | out | One value replaces another on the same spot (a number, a status, a label). |
| **whip-off** | 0.13–0.2 s (4–6 f) | in | What leaves whips off sideways with a heavy horizontal blur. Always paired with a push-in on what stays. |
| **push-in** | 0.3–0.6 s, 1.3× at most | cam | The camera pushes toward what stays after a whip-off, or onto the detail the line names, then holds. |
| **scale dive** | 3–5 levels × 0.35–0.45 s (about 1.8 s) | in → none → out | One continuous zoom through nested levels (product → part → detail). Each level fades in at the centre of the last and the dive lands on a clean diagram. No blur, no fade to black, no hard cut. Once per reel. Run backwards it is a pull-out. |
| **land** | by gravity (about 0.3–0.5 s) | physics | A dropped object falls and lands with dust and no bounce. |
| **hold** | up to 2 s | none | The art holds on a key number while the captions keep the frame alive. The only still frame allowed past 1.2 s. |
<!-- move-list:end -->

**In the kit** (`B.run("<helper>", layer, at, {…})`, `kit/API.md`): enter → `enter`, `rows`, `blurIn`, `wipeIn` · exit → `exit`, `away`, `wipeOut`, `unpop` · pop → `pop`, `bpop` · swap → `swap` · whip-off → `whipOff` · push-in → `pushIn` · scale dive → `scaleDive` · land → `B.drop`, or `land` / `dropDust`. Their defaults are the timings above; pass a duration only to fit a word.

### 0.3 World
There is one world, the lit world. A brief that says `Style: lit world`, `Render tier: lit`, or nothing means this file. A brief that still says `Style: line world` was written for a retired look: build it lit and say so.

- **Objects** are drawn in html/svg with real light and thickness (5.10), or are transparent PNG renders in `assets/3d/`. The subject fills about 60–90% of the frame width.
- **Cuts** carry something across: a match cut, a carried object, a conveyor, a whip-off with a push-in, a scale dive. A plain hard cut is rare.
- **The camera** may drift or push gently through a hold.

## 1. The look

Near-black and quiet, so the lit thing is the only thing. An object has weight: a bright top-left edge, a dark lower-right one, visible thickness, real parts, a contact with the ground. The hook says its claim in big white capitals over the object. A concept keeps one colour from start to end, in its object and in its caption box. Real screenshots prove the claims. Every now and then the ground turns into a light studio, for the beats where the viewer does something. Nothing decorative: no grid, frame lines, scene bars, corner marks, leader lines, isometric outline art, sparkles or emoji.

## 2. Colour

| Token | Hex | Use |
|---|---|---|
| ink | `#ECEBE6` | text and marks on dark |
| paper | `#0E0F11` | the base black |
| dark ink | `#15171d` | text on light grounds and light materials |
| muted | `#a5a7ab` | a second line under a label |
| lime | `#D3F654` | the brand accent: the CTA, a fact pill, a caption box without its own colour |

- **Identity colours carry the reel.** The direction gives each concept one colour (the product's from its logo or UI, the rival's usually grey metal). It is on the concept's object, its numbers and its keyword's caption box, and never on anything else. Two or three are enough.
- **Lime stays rare:** pills like "NO ROOT", the CTA. It's not a second identity colour.
- Status uses what the product shows (green done, red recording).
- Parallel things that must be told apart (threads, lanes) take `light.cjs`'s `PAL`.

## 3. Type

Inter only (`assets/fonts/Inter-var.woff2`). Monospace is for real commands, code and file names.

| Role | Size | Weight | Form |
|---|---|---|---|
| Hook headline | 80, or 60 over 128 | 700–800 | CAPITALS, centred, y ≈ 184–400, `B.headline` |
| Big number, name | 110–300 | 700–800 | with thickness (`B.solid`) or in metal |
| Label | 34 (28 the least) | 600 | CAPITALS, `.04em`, `B.label` |
| Fact pill | 38–52 | 800 | dark on lime, `B.tag` |
| Source or condition line | 26 | 400 | muted, under its label |
| Captions | 72 | 700 / 450 | section 8 |

Nothing under 26 px except text inside a real screenshot or its replica. Numbers use `font-variant-numeric:tabular-nums`. Text passes 4.5:1 (3:1 when large).

**The on-screen headline states the core claim plainly:** what you can now do, and the surprising condition: "RUN LINUX ON ANDROID / WITHOUT ROOT", "LOOKS LIKE OBS. / 70× SMALLER." Use a number only when it is the claim. It is up at frame 0 and leaves when the hook's first idea is done.

## 4. Frame and grounds (1080 × 1920)

| Zone | Position | Contents |
|---|---|---|
| Top safe area | y 0–170 | ground only (Instagram's UI) |
| **Field** | x 40–1040, y 170–1305 | all art, labels, screenshots |
| Caption band | y 1392–1560 | captions |
| Bottom safe area | y 1560–1920 | ground only |

- An object may run off an edge on purpose (a tall phone fading out at y ≈ 1180–1305, `B.fadeOut`; chains from the top; a chip's board). Text never does.
- The art sits a little above the middle of the field; the subject is centred or in clear balance with one other thing.
- Labels don't overlap objects unless they are printed on them.

**Grounds** (`GROUND` in art.cjs, set by reel second in the storyboard's `GROUNDS`):
- `dark()`: `#26272c` → `#101010`, a soft lift behind the subject. The default.
- `haze(colour)`: the same with the identity colour in it: the hook, a hero beat.
- `studio()`: off-white with a soft horizon: a "you do this" beat (install, choose, move files). Mark it `light: true` and the captions turn dark on the same frame. Objects on it get a real shadow down-right, not a glow; dust is grey there.
- A ground changes on a word, with the subject carried across it. Two or three changes a reel at most.

## 5. Objects

- **Draw the thing itself.** A claim becomes a physical thing doing what the line says: 588 MB is a slab that breaks into 70 cells of true size; "no streaming" is a dark LIVE sign whose chain snaps; a sandbox is a glass cube. Prefer that to an icon with a label.
- **True to scale.** Counted parts, bar heights and shares match the real numbers.
- **Finish it.** Give a hero object a face, a side, an edge highlight and at least one real part (screws, a lamp, pins, a crown, a hinge). Look at the frame at `--big` before you call it done.
- Common pieces are in `kit/scripts/lib/art.cjs` (metal, tile, monitor, phone, shot, dust ...). How bigger ones are built: `references/pieces/` (cube, voxels, chip board, padlock, stopwatch, folder, coin, steel number).

### 5.7 Screenshots
- Real ones, in a plain 2.5 px ink outline (`B.shot`) or inside a drawn device. Never stretched or recoloured, no drawn title bar, no tilt at rest.
- One screenshot proves one claim: crop or push to the part the line names. At least 420 px wide, better the full width.
- **None before the twist's result** (about 3 s), except when the shot is the hook's own object, like an app screen in the phone. No README or web page to read before about 12 s.
- Two screenshots change by a **frame swap** and one arrives by a **frame drop** (7): the frames move, never the picture inside a frame.

### 5.9 Drawn app UI (light replica)
When the reel draws an interface instead of showing a shot of it:
- **A close, simplified replica of the real UI**: its layout, words, colours and real contents, with fewer rows and icons so it reads on a phone. Look at its screenshots first. Never grey placeholder bars.
- **In light mode** (the product's light theme, else white cards), except a screen that is part of a drawn device showing the app's own dark UI, or a product with no light look at all.
- **The cursor does every click and drag** (a finger's touch on a phone). It arrives before the word, presses on it, and the thing pressed changes state.
- Pieces: `light.cjs` (`B.light({ acc: "<product colour>" })`; in a scene `F.clicks`, `F.press`): `win`, `btn`, `badge`, `toggle`, `bar`, `tagRow` ... White surface, 14 px radius, hairline, `#15171d` headings, `#3d414b` body, `#686d7b` muted, the product's accent on the one primary button.
- **Size:** the window's built-in text is about 22 px. Draw or scale the window 1.2–1.5× so its text is at least 26 px in the frame (`storyboard.mjs` lists what is smaller).
- Icons and logos come from `logos.mjs`, never drawn by hand.

### 5.10 Materials and light
- **One light rig:** the key is upper left for the whole reel. Every bevel has a light line top-left and a dark one bottom-right; shadows and thickness go down-right. The only other light belongs to an object (a lamp, a screen, neon).
- **Material cast:** each hero object is one or two materials, chosen for what it means, and it never changes material. Five or six in a reel at most. In art.cjs `metal("gunmetal" | "steel" | "#colour")`; the animated builders are in lit.cjs (`M.MAT`).

  **Material meanings** (`pool` = the soft light under it on a dark ground):

  | material | stands for | glossy (sheen OK) | pool |
  |---|---|---|---|
  | `gold` | the hero result, the win (once per reel) | yes | `#d3a224` |
  | `goldBrushed` | an award, badge, plaque, medal | yes | `#c89a1f` |
  | `steel` | hardware: plates, rails, rows the product builds | yes | `#868a94` |
  | `aluminium` | device bodies, bezels, frames, viewports | no | `#cfd2d8` |
  | `gunmetal` | machine blocks, the system core, the heavy rival | no | `#5c5f67` |
  | `plastic` | a generic or cheap device, the old way | no | `#62656e` |
  | `glass` | screens, dark UI slabs, list rows | yes | `#545862` |
  | `white` | tiles and cards on the light studio | no | (light ground) |
  | `paper` | documents, receipts, file cards | no | `#ece8dc` |
  | `pcb` | boards, chips, electronics | no | `#1f6a45` |
  | `M.enamel(col)` | a concept's identity colour (brand tile, platform part) | yes | `col` |
  | ghost outline | not there yet: 1.5 px `rgba(214,218,226,.26)`, no fill | no | none |

- **One lit subject.** In every frame one object is the subject; the rest go to about 45% and a 6 px blur (`M.dim`). One glow at a time.
- **Charts are objects:** stacked plates, cylinders, rows of real things, in the material of what they count, with the number counting up beside them and the source or test condition in small type.
- **Text on an object** passes the contrast check too: dark on light metal, light on dark.

## 6. Scenes

The script's order is Hook → Twist → Meet → How it works → Extras → CTA.

### 6.0 The first 12 seconds
- **Hook:** object and headline up at frame 0 (or landing within 0.5 s), already moving. Then it does something within a second: it splits, opens, answers.
- **Twist** (about 4–10 s): the most surprising true fact, shown happening. The end of the hook's object becomes its start.
- **Meet** (1.5–3 s): the product's tile and name, one or two fact pills or platform tiles, and straight on.
- Never: an empty frame that fills up slowly, or a page to read.

One idea should run through the reel and come back at each turn (a red capture frame that keeps one part and lets the rest fall; a light that shows what is drawn). The climax gets the biggest move, and a hold after it.

### 6.1 CTA (last scene, the same in every reel)
`L.ctaScene` draws and moves it: the repo page (964 px wide), `Comment KEYWORD` with a lime underline, the button that the cursor clicks (COMMENT → COMMENTED). **Add nothing:** no logo, props, glints or trust points. The keyword comes from the line `Comment "KEYWORD" and I'll DM you the GitHub repo link!` (`reel.json` → `cta.keyword`). Only the way in may be directed (usually a whip from the scene before).

## 7. Motion

- **Eases** (`E` in a scene's timeline; nothing overshoots): `E.out` arrivals · `E.in` exits · `E.inOut` between two rests · `E.cam` camera · `"power1.in"` anything falling · `"none"` counters and steady travel.
- **On its word.** Each event lands on the word that names it (`script/cues.md`), contact and clicks included: time the end of the fall, not its start. Nothing sits on screen waiting for its line.
- **Overlap.** The next thing is already arriving while the last one leaves. Exits are shorter than entrances.
- **Blur only while moving** (a whip, a rack focus); sharp at rest.
- **Mass objects.** What falls, is thrown or breaks moves by gravity (6000 px/s², so fall time = √(2·height / 6000)), and only such things may tilt, tumble or swing. Interface, type and camera stay calm.
- **Drop dust (the default drop):** contact on the word, 1–3% squash, a white dust burst along the base that fades in about 0.45 s, no rebound. Medium things kick the frame 2 px, heavy ones 4–6 px. `B.drop(layer, dustLayer, tc, [cx, baseY], { dy, kick })`; `L.dropDust` in raw scenes.
- **Frame swap** (one screenshot to the next): the old frame slides out left tilting −7° (12 f, accelerating) while the next comes in from the right at +7°, straightens, drops 40 px and lands with dust. `L.frameSwap`.
- **Frame drop** (a screenshot that arrives alone): it falls 300 px and lands flat with dust along its base and a 4 px kick. `L.frameDrop`.
- **Sheen:** one band of light over one glossy face, 8 f, just after it settles or on the product's name. About one per 5–8 s, never on matt material.
- **Between scenes,** by what the cut means:

  | Cut | When |
  |---|---|
  | **carry / match cut** (most cuts) | the next scene continues the same thing: one piece, drawn by both scenes at the same place |
  | **whip-off + push-in** | change of subject |
  | **conveyor** | the old goes up and out as the new comes up under it |
  | **pull-out** | the picture turns out to be on a screen, inside a thing |
  | **scale dive** | down through levels to a detail, once per reel |
  | **ground switch** | from "how it is" to "what you do", the subject holding its place |
- **Banned:** elastic, bounce and back eases (except the caption box's pop), shakes, spins for show, glitches, long slow moves over about 0.6 s that aren't a dive or a drift, anything that loops forever.
- **Seek-safe GSAP only:** one paused timeline, `fromTo` with `immediateRender: false` (`B.ft` does it), start states with `gsap.set` (`B.set`), no `Math.random`, no clocks. Animate transforms, opacity, clip-path and filter, never top / left / width / height.

## 8. Captions

Karaoke captions with a keyword box, built by `captions.mjs` from the voice; defaults in `scripts/config.json`, per reel in `reel.json` → `captions`.
- No plate. Inter 72 px, centred, top at y 1392, one or two lines, at most 4 words and 24 characters a group, broken at punctuation and pauses.
- Each word blurs in on its own time; the newest is bold white, earlier ones drop to grey. Over a light ground both turn dark by themselves (`light: true` on the ground).
- **One keyword per sentence** gets the box: `"keywords": [{ "word": "vertical", "col": "#ff7a7e" }]`, spelled as in `script/cues.md`, `nth` for a repeated word. `col` is the concept's identity colour, lightened until it reads on its ground (3:1); without it the box is lime.
- No emoji.

## 9. Checklist (look at every sheet with it)

- One subject, big, lit from the upper left; it has thickness and real parts.
- The hook's object and headline are readable on frame 0, and the claim is plain.
- Each concept keeps its colour; lime only on pills and the CTA.
- Everything inside x 40–1040, y 170–1305; captions clear below.
- Drops land on their word with dust, no bounce. No still stretch over 1.2 s.
- Drawn UI is a light replica with real contents, and a cursor or finger causes each change.
- Screenshots are real, framed, unstretched, and prove the words being said.
- Scale and numbers are true, with their source or condition shown.
- Both sides of each cut show the same picture.
- The reel has one new thing no reel before it had.
