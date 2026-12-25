# DESIGN.md: the repo-reel frame style

This file defines how every frame of a repo reel looks and moves. Read section 0 first.
- **Core rules (0.1) hold in every reel.** Nothing overrides them.
- **`direction.md` overrides everything else.** The rest of this file is the house default: world style, palette, page and grid, line work, type, frame chrome, captions, scene patterns and motion describe how a reel looks when its direction brief says nothing. When `direction.md` sets a world style (0.3), a render tier, a ground plan, identity colours, an accent, caption colours, a type choice or a pattern, build that, and where it is silent use the defaults here. Voice and music are set by WORKFLOW.md, not by this file.
- **Open: motion and layout.** The scene patterns in 6 and the primitives in 7 are worked examples, not a closed list. Each reel designs the scenes its content needs, held to the same bar as the kit: verify.mjs clean, readable on a phone, and consistent within the reel (one light rig, one accent logic, one caption system from first frame to last).

Visual reference: `references/style-reference-dark.png` (the line world). The history behind these rules is in `notes/HISTORY.md`; no step loads it.

**Contents:** 0 Core rules, move list, world styles · 1 Style · 2 Palette · 3 Type · 4 Frame anatomy · 5 Building blocks (5.1 Projection … 5.10 Lit tier) · 6 Scene patterns (6.0 first 12 s, 6.1 CTA) · 7 Motion · 8 Captions · 9 Checklist

---

## 0. Core rules, the move list and the world styles

### 0.1 Core rules (every reel; `direction.md` can't change these)
1. **One subject per beat.** Each beat shows the one thing its line is about. Everything else has left, is dimmed or is out of focus.
2. **Something changes every 0.5–0.8 s:** an object arrives or leaves, a move, a push-in, a value swap, a cut.
3. **No frame stays still longer than about 1.2 s.** The one exception is a **hold** on a key number (0.2), up to about 2 s, while the captions keep the frame alive. `verify.mjs --still` warns on any longer still stretch, and reel-direction's `hits.mjs` warns on any gap over 1.2 s in the hit list.
4. **Moves come from the move list (0.2)** at its timings. A beat that needs a move the list doesn't have may add one, at the same pace.
5. **The hook's main object is on screen by 0.5 s** (6.0; `verify.mjs` fails a sparse frame 0).
6. **A dropped object lands with dust and no bounce** (7 "Drop dust").
7. **The last scene is the default CTA** (6.1).

### 0.2 The move list (shared with reel-direction; both copies are identical)
The same named moves, with the same timings, in this file and in reel-direction's `references/move-list.md`. A direction brief names them in its hit list; the kit helpers below build them.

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

**In the kit** (timeline helpers, `kit/API.md`): enter → `enter`, `slide`, `wipeIn`, `plateIn`, `kin`, `rows` · exit → `exit`, `away`, `wipeOut`, `kout`, `unpop` · pop → `pop`, `bpop` · swap → `swap`, `swapName` · whip-off → `whipOff` · push-in → `pushIn` (or a scene's `camEnd { s }`, 1.3 at most) · scale dive → `scaleDive` (pull-out: `{ back: true }`) · land → `land`, `dropDust`. Their defaults are the move list's timings; pass a duration only to fit a word.

### 0.3 World styles
A reel is built in one of two worlds. The direction brief picks one with a `Style:` line (`Style: line world` or `Style: lit world`); with no brief, or no line, it is the line world.

- **Line world** (the house default, sections 1–9 as written): isometric line art on a near-black page with a faint column grid and the frame chrome. Its camera never crawls (7 "Camera"), because thin outlines shimmer when they drift.
- **Lit world:** rendered 3D objects on a near-black floor. It uses the lit tier (5.10) as its default render tier.
  - **Ground:** a near-black floor, `#0f0f0f`–`#101010`, with a soft radial lift (`#191a1f`–`#26272c`) behind the subject. No grid and no scene bars. One shared set across the reel is optional.
  - **Objects:** pre-rendered 3D images with transparent backgrounds (`assets/3d/`, see README "3D images") or `lit.cjs` objects (5.10). One subject fills about 60–90% of the field width.
  - **Cuts:** no hard cuts. Scenes join with whip-off + push-in, the scale dive, match cuts or a carried object.
  - **Camera:** a gentle drift or push across a hold is allowed, because a rendered image doesn't shimmer the way a 2.5 px outline does.
  - Supporting parts (labels, tags, captions, the CTA) stay as in the line world.

---

## 1. The style in one paragraph

This is a quick, technical, editorial product illustration on a near-black page.
Dark-grey **isometric objects** are drawn with **thin, even, off-white outlines** and flat fills. They sit on a faint **column grid**.
An **acid-lime brand accent** marks the reel's own signals: check tags, plates, the caption keyword box and the CTA. **Visual components** (lanes, threads, segments, chart series, progress, a file map, data flowing between objects) may use the colourful **data palette** (section 2) instead of lime alone, so many parallel things can be told apart. Everything else stays neutral.
Text uses **Inter**, laid out like a printed spec sheet: small all-caps callout labels with leader lines. There is **no header block and no hero word** (no title, kicker, subtitle or big per-frame heading). The illustration carries each frame, and the captions carry the words.
In the line world there are no gradients, drop shadows, glows (the exceptions: the glowing screen frame round a real clip, 5.4, and the hero objects and grounds of a **lit-tier** reel, 5.10; the lit world, 0.3, lifts them for its objects and floor), rounded "app UI" chrome or hand-drawn wobble in the reel's own frame. It should feel like a diagram from a well-designed hardware manual.
The one exception is a **drawn app interface** (the product's own app, a downloader, a dialog, a dashboard): it is drawn as a **close, simplified replica of the product's real UI in its light theme**, with real contents, and a **cursor** does every click and drag in it (section 5.9). Never grey placeholder blocks.

**Keywords:** isometric, line art, technical manual, editorial, precise, quick, monochrome plus a lime accent and a colourful data palette.

---

## 2. Colour palette

| Token | Hex | Role |
|---|---|---|
| `paper` | `#0E0F11` | Page background, the dominant colour. Near-black with a faint cool cast. |
| `hi` (paper-hi) | `#18191C` | Raised flat surfaces: label plates, app windows and title bars, keys, LEDs. |
| `sheet` | `#16171A` | Paper sheets and document faces. |
| `grid` | `#24252A` | Column-grid rules and the mid horizontal rule. |
| `rule` | `#34363B` | Hairline at the bottom edge of the grid field. |
| `g100` | `#3A3C40` | Lit top faces of hardware (the lightest object tone); empty gauge cells. |
| `g300` | `#2C2D31` | Mid fills: placeholder blocks, left side faces. |
| `g500` | `#202124` | Shaded right side faces, antenna cores. |
| `g700` | `#111214` | Recesses: port slots, circuit traces. |
| `g900` | `#0A0B0C` | Screens and dark insets (phone screen, laptop screen, chip top). |
| `dark` | `#4A4C51` | Neutral fill: the dark block arrow and the "X" (failed/no) tag. |
| `ink` | `#ECEBE6` | All outlines and all text. A warm off-white; never pure `#FFF`. Also used for marks on dark screens ("5G", signal bars, chip text). |
| `lime` | `#D3F654` | **The brand accent.** Shaded cube faces use `limeL #B9DC3A` and `limeR #9DBF2B`. |
| `on` (on-lime) | `#0E0F11` | Anything drawn *on* lime: check marks, the plus, lime outlines, the progress-fill edge and the caption keyword box's handle edges. |

**Data palette** (`PAL` in `kit/scripts/lib/light.cjs`): colourful fills for **visual components**, used in this order so neighbours always differ:

| # | Hex | | # | Hex |
|---|---|---|---|---|
| 0 violet | `#8b7cf6` | | 4 amber | `#f2b632` |
| 1 blue | `#5b8def` | | 5 pink | `#f0609e` |
| 2 cyan | `#22c3e6` | | 6 purple | `#a37cf0` |
| 3 teal | `#2ec4a6` | | 7 green | `#3ccf91` |

Rules:
- **60 / 30 / 10 split:** page (60%), greys and off-white line art (30%), colour (at most 10%, usually under 5%): lime plus any data-palette fills together.
- **Lime vs the data palette.** Lime is the reel's own voice: check tags, the plus tag, plates' lime edges, block arrows, the caption keyword box, the CTA underline and the implode seed stay lime. **Visual components may be colourful instead of lime-only:** connection lanes, threads, a file map's segments, chart series, progress fills, parallel tubes and pulses, per-item highlights in a drawn UI. Use the palette when several parallel things must be told apart (32 threads, 8 lanes, a chart's series); a single flow can stay lime. Take the colours in `PAL` order (or `PAL[(i * 3) % 8]` to spread neighbours), never a random hex.
- Lime shapes are outlined in `on` (dark), never in ink, so they read as solid accents. This covers lime tubes, cubes, gauge cells, block arrows and tags. Marks on lime are always `on`. Data-palette fills on the dark page get the same `on` edge; inside a light drawn UI they need none.
- Never put lime or data-palette text on the page. Colour is a fill, never a text colour (a drawn UI's own coloured labels, links and badges are the exception, as the product shows them).
- Light falls from the top: top faces are the lightest (`g100`), left faces one step darker (`g300`), right faces darkest (`g500`).
- Status in the reel's own frame is lime versus grey: a lime check tag means good, a `dark` X tag means no or failed. Never red or green tags. (Inside a drawn UI, status follows the product: its green "Completed", orange "Paused".)
- Small-text contrast: ink on paper is about 16:1, and every text check must pass WCAG AA.
- The tokens live in one place, `kit/assets/js/iso.js` (`T`), plus `PAL` and the light UI tokens `C` in `kit/scripts/lib/light.cjs`. Generated CSS and SVG read from them, so never hard-code a random hex value in a scene (a product's own colours, read off its site, are passed to `light.cjs` once).

---

## 3. Typography

**Inter only** (`assets/fonts/Inter-var.woff2`, weights 400/500/600, declared with `@font-face` in every composition). No monospace, italics, outlined text or text on lime. For numbers, use `font-variant-numeric: tabular-nums`.

| Role | Size | Weight | Case and tracking | Where |
|---|---|---|---|---|
| Callout label ("NEW / CONNECTION", "SPARE SPEED") | **30px**, 36px line step | 400 | ALL CAPS, `0.04em` | SVG text in the margins, joined to its object by a leader. Wrap to two short lines. |
| Object caption ("WI-FI", "PHONE") | 30px | 400 | ALL CAPS, `0.04em` | Centred under an object. |
| Label plate ("FREE + OPEN-SOURCE") | 30px | 600 | ALL CAPS, `0.04em` | Inside a plate (section 5.6). |
| Window title ("Browser") | 26px | 500 | Sentence case | Drawn window title bars only. |
| Data readout ("9.6 MB/s", "10 Mbps") | 30–56px | 600 | As written, tabular numbers | Inside windows and above bars. |
| CTA line ("Follow for more useful tools") | 56px | 600 | Sentence case, `-0.01em` | The CTA frame only. |
| URL plate | 34px | 500 | As written, `0.01em` | The CTA frame only. |
| Captions | 72px | 700 newest word, 450 earlier words | Sentence case, `-0.015em` | Section 8 (white, not ink: the caption system's own colours). |

Text is always ink, on the page or on a dark plate (the captions are the one exception: white and muted grey, section 8). Labels never sit on top of objects.
Inside a drawn app interface (5.9) the type follows `kit/InterfaceDesignGuideline.md` instead: Inter 400/510/590 with `cv01`/`ss03`/`zero`, white headings, grey body text, and a mono face for code, commands, file names and IDs. The table above covers everything outside those windows.

---

## 4. Frame anatomy (1080 × 1920)

| Zone | Position | Contents |
|---|---|---|
| Top safe area | y 0 → 170 | Empty page. The Instagram UI sits here. |
| **Grid field** | x 58 → 1022, y 170 → 1305 (`.lift` coords = screen coords: the stage scale is 1) | All illustration, labels and screenshots. |
| Chrome band | y 1320 → 1360 | The scene bars (frame chrome, below; line world only). Nothing else. |
| (full bleed) | x 0 → 1080, y 0 → 1920 | Only a full-bleed screenshot scene (6, "full-bleed README scroll"), placed with `L.fullBleed()`. |
| Caption band | y 1392 → 1560 | The karaoke captions (section 8), centred, one or two lines. |
| Bottom safe area | y 1560 → 1920 | Empty. The Instagram UI sits here. |

- **Stage scale:** `L.STAGE_K` = 1, so the art sits 58 px from both side edges on screen. Scenes are laid out in the field above (58 → 1022, 170 → 1305), and `build-scenes` checks boxes there. Every scene shares the scale, so match cuts line up. The default camera is a 6px rise (`camEnd { s: 1, y: -6 }`). A push-in (0.2) goes to 1.3× at most, toward the subject, and a full-width window must never get a camera scale above 1 (it would leave the frame).
- **Grid:** 11 vertical rules at x = 24 + 103.2·i (i = 0…10) from y 170 to 1310 (the rules span x 24 → 1056, wider than the art), plus a horizontal rule at y 800, all `grid` 1.5px, with no bottom hairline (so no frame closes round the art). The grid is a persistent background composition: it never moves, fades or changes between scenes. The lit world (0.3) has no grid.
- **Frame chrome:** the margins of a technical manual's page, drawn in the same bg composition as the grid (`L.chrome`, written by `build-scenes.cjs`). It is part of every line-world reel:
  - **No registration marks** (they box the art in) and **no frame number**.
  - **Scene bars:** one 26 × 5 bar per scene (6px gaps), right-aligned to x 1056 in the chrome band, `rule` track; each fills ink (scaleX, 0.4s `E.out`) as its scene starts.
  - No lime, no text, and it moves only on a cut.
- **Margins:** 58px left and right, on screen too. Nothing goes past x 58 or x 1022, except a full-bleed shot.
- **Centring:** each scene's art is vertically centred in the field (art spans about y 260 → 1250). A scene is drawn at natural coordinates and shifted with a per-scene **lift** (the `.lift` wrapper's `top`, e.g. -140px), never by moving every object.
- **One subject fills the frame:** each beat's subject is big and alone (core rule 1). In the line world it takes most of the field width; in the lit world about 60–90%. Don't fill the space round it with decoration or a second subject.
- **One vertical story per frame:** objects zig-zag down the page (top → middle → bottom left/right), joined by tubes or arrows, so the eye reads top to bottom like a flowchart.
- **No overlaps:** objects never overlap each other, and labels never overlap objects. Element ids are unique within a scene.

---

## 5. Building blocks

These exist as helpers in the kit. Reuse a kit object first. When a beat needs one that doesn't exist yet (terminal, database, cloud, queue…), build it from iso boxes and the `T` tokens with the same line work, in the reel project's own `scripts/lib/reel-lib.cjs`. It moves into the skill's kit (listed in 5.4 or 5.8) only by SKILL.md rule 8.

### 5.1 Projection
- **30° true isometric** for every 3D object (`make(ox, oy)` in `iso.js`: x runs down-right, y down-left, z up). The same viewpoint and scale family is used across the whole reel.
- **UI is flat and frontal:** app windows, screenshots, plates, icons, the stopwatch and gauges are not projected.

### 5.2 Line work
| Stroke | Width | Use |
|---|---|---|
| Primary outline | **2.5px** | Silhouette and every face edge of every object, plates, windows and screenshots. |
| Detail line | **1.25–2px** | Keys, slots, seams, gauge cells, small LEDs. |
| Leader line | **2px** | Label leaders, with orthogonal elbows and a solid triangular arrowhead (13 × 12). |
| Grid | **1.5px** | Background only. |

Use round caps and joins. Line weight never changes with depth.

### 5.3 Fills (3-tone, flat)
Top = `g100` (or `hi` for small parts), left = `g300`, right = `g500`. Recesses and screens = `g700` / `g900`. There are no gradients, soft shadows, highlights or glare. Depth comes only from face tone and outlines. (A lit-tier reel's hero objects follow 5.10 instead; its supporting line objects still follow this.)

### 5.4 Objects (library)
- **Hardware:** router (box, two antennae, three LEDs with one lime), phone (slab, dark screen with "5G" and signal bars), laptop (open lid, key grid, dark screen with a lime glyph), adapter or chip board (slab, port row, traces, "MP"-style chip), Ethernet box (two ports, lime LED), workspace (closed container, lid seam, folder mark, lime LED), stopwatch (flat dial, lime pie sweep).
- **Data:** packet cube (lime, 22px, or 18px when there are many lanes), cable tube (double line: ink outline, `paper` core, w 10, or 8 when there are many lanes), lime flow tube (same, with a lime core and dark edge), gauge (10 cells, lime = available), progress bar (`hi` track, lime fill wiping left to right).
- **Arrows:** chunky lime block arrow for the main "this becomes that" step; `dark` block arrow for a neutral flow.
- **Drawn app window:** a close, simplified replica of the product's real interface **in its light theme**, with real contents, built with `kit/scripts/lib/light.cjs` (section 5.9). Grey placeholder blocks (`appWin` + `ph`, `agentWin`'s rows) are retired. Keep `appWin`/`appWinC`/`agentWin` only for old examples.
- **Icon tile:** a 68px flat square (`hi` fill, ink outline) with a simple line icon, used in checklist rows. The icon (and any brand mark in a tile) comes from the thesvg MCP (`kind: "ui"`, `look: "outline"`, inked `#ECEBE6`; WORKFLOW.md 4.3), not drawn by hand.
- **Cursor:** a flat arrow pointer in ink with a dark edge. In a drawn UI it does every click and drag (`light.cjs` `cursorSvg` + `clicks` + `press`; section 5.9).
- **Media card** (`mediaCard(id, ox, oy, kind)`): a thin iso slab standing on its edge with a dark screen showing the medium: `video` (play mark + lime subtitle bar), `voice` (waveform bars, centre ones lime), `image` (mountains + lime sun). Use it for content types (videos, voiceovers, images) rather than devices.
- **Version layer** (`layer(id, ox, oy, z, "V1")`): a thin iso sheet with its name on the top face. Stack several at rising z for a version history or a layered build; wrap each in its own group so the stack can explode (section 7).
- **Settings slider** (`slider` + `sliderAnim`): flat track, lime fill and a square knob inside a window; the knob glides and the fill grows with it. Use it for "adjust the settings", tuning, or a manual change.
- **Highlight box** (`hlBox(id, x, y, w, h)`): a 4px lime outline with dark edges on both sides, laid over a screenshot region and popped on the word that names that region (a tab, a row, a tool grid).
- **More icon tiles:** `image` (thumbnail), `mic` (voice), `pen` (scripts/writing), `figure` (stick figure).
- **v4 motion objects:**
  - **Layered app window** (`appWinC(id, x, y, w, h, title, inner, {attr})`): an `appWin` whose chrome and contents sit in one layer (`#id-c`), so the contents can wipe out and leave the bare outline. That outline is what a morph frame picks up at a match cut.
  - **Morph frame** (`mframe(id)`): a window outline built from five transform-only parts (fill and four 2.5px edges), each motion-blurred. It changes size and place without distortion: the edges stay 2.5px at any size.
  - **Trim rect** (`trimRect`) and **trim highlight box** (`hlTrim(id, x, y, w, h)`, HTML inside a window): an outline or a lime 4px box with dark edges that draws on as a trim path, instead of popping.
  - **Data pulse** (`pulse(id, d, {lime, len, w})`): a short segment that runs inside a tube's core (`dark`, or lime with a dark edge). Use it for traffic where cubes would crowd the frame.
  - **Kinetic label** (`klabel(id, x, y, lines, {a})`): a callout label (same type as section 3) with each word in a mask, so it can rise in word by word.
  - **Typed value** (`typed(id, text)`): text whose characters rise in one by one inside a mask. Use it for field values and terminal lines. `--` stays one unit.
  - **Label plate mask:** a plate's name sits in `.pt > .pw`, so `plateIn()` can wipe the frame and rise the name. It looks the same at rest.
  - **Swap plate** (`swapPlate(id, x, y, w, from, to, kind, kindTo)` + `swapName(id, at)`): a plate whose name rolls to a new value inside the same mask (the old name rises out as the new one rises in, and the old tag pops out). The longer name sizes the mask, so neither is clipped. `plateIn` rises only the first name. With `kindTo` the new value gets its own tag, popping in as the roll lands (a verdict that flips: CLUTTERED HOME SCREEN ✕ → CLEAN HOME SCREEN ✓). Use it when a carried plate becomes something else on landing, or for a value swap.
- **Screenshot objects (`kit/examples/paseo/`):**
  - **Screen frame** (`screenWin(id, x, y, w, h, screens, {over})`): a bare 2.5px ink outline (no title bar, 5.7) whose inside is a viewport (`#id-v`, (w − 5) × (h − 5), overflow hidden) holding one or more real screens (`{id, src, w, h, x?, y?, inner?, attr?}`) that push, zoom and pan inside the fixed frame. `inner` HTML moves and zooms with its screen; `over` is a fixed layer (`#id-o`) for trim boxes that must not zoom. The viewport sits in `#id-c`, so the bare outline is left for a morph frame. Size screens with `fitShot(ar, vw, vh, "width" | "cover")` and the frame to the screen (h = shot height + 5), so no empty strip shows. A single still shot can also use `shotBox`.
  - **Shot box** (`shotBox(id, x, y, w, h, src, {pad, inner})`): a bare screenshot (a phone screen) or a logo tile in the 2.5px ink outline, contents in `#id-c`, so it can be a morph source or target. `pad` insets a logo and keeps its aspect.
  - **Agent window** (`agentWin(id, x, y, w, h, title, logo, {lines, logo, lx, extra})`): a drawn app window for one agent: its logo, placeholder rows, and a lime progress bar (`#id-pf`, grows with `scaleX`). `lx` moves the rows' left edge when `extra` puts something in the logo's place.
  - **Branch rails** (`rails(id, trunk, branches, nodes)`): a git graph. A neutral trunk tube and branch tubes draw on; each branch has a lime twin (`#id-g<i>`) that draws over it when changes flow down it, and commit dots (`#id-n<k>`) pop as the trim passes them.
  - **Dimension line** (`dimLine(id, x1, x2, y)`): a measured span with end ticks. The line trims out from its centre both ways, and the ticks pop at its ends. Use it for a distance or a size ("away from your desk"), with a kinetic label above it.
- **Device objects:**
  - **Phone frame** (`phoneFrame(id, x, y, w, h, inner, o)`): a flat frontal handset (UI is flat, 5.1) for an app the reel draws on a phone. Rounded bezel body (`g500`, 2.5px ink), two volume buttons left and a power button right (9px proud of the body), an inset `g900` screen with a status bar (9:41, punch-hole camera, signal, battery) and a home indicator. The screen's contents (`inner`) are laid out in a 400 × 580 design space and scaled to the screen, so the same drawing works at any size. Its body is a morph-frame rect: `wipeOut("#id-c")`, hide `#id` on the cut. Use it in place of a screenshot only when the reel draws the app itself; a real phone screenshot still goes in `shotBox`.
  - **Glowing screen frame** (`glowFrame(id, x, y, w, o)` + `glowRun(id, t0, dur)`): the frame for every "your screen" beat that shows a real clip or shot. A rounded `g900` frame (radius 24) round a 16:9 screen inset 10 px, a lime border (2px, 0.55) with a soft glow, and a short lime pulse circling it at an even pace (`glowRun` in the anim; pass the first scene's length as the second's `t0` across a hold cut so one pulse runs on). Full width is `glowFrame(id, 66, y, 948)` → screen 928 × 522. Returns `scr` (put the clip there in a div with `border-radius: 14px; overflow: hidden`), `box` and `h`. Motion used with it: the clip plays from frame 0; on a "doesn't work / doesn't boot" beat the picture powers off and the glow dims (pulse strokes `#id-p0/-p1/-p0g/-p1g` and `#id-bg` to 0, the border `#id-b` to 0.2). It is the one glow the reel allows; keep it subtle. The old front monitor (bezel, chin, stand) is retired. A scene holding a `<video>` leaves its stage untimed (the scene shell does this), so the check's `video_nested_in_timed_element` never fires.
  - **Game controller** (`pad(id, ox, oy, u, marks)` / `padAt(id, cx, base, u, marks)`): a crafted iso controller (5.8): bevelled body on two grips, d-pad, four face buttons, two sticks, one lime home lamp (`#id-lmp`, opacity 0). `marks: "ps"` is the white DualSense look (white body and grips, black centre, white touchpad, the four PlayStation shapes; the whites are the lib's `PAD_WH`, the one sanctioned exception to the grey tones), `"xbox"` the dark body with A B X Y. 300 × 205 plan at u = 1; parts `#id-p0..p2` for `assemble`. Use it for games, consoles, emulators and controller support.
- New tools often need new objects (terminal, database cylinder, server rack, cloud, file stack, Git branch, container box, lock, API block). Build each one from `make().box()` (or the Anatomy kit, 5.8) and the same tones in the reel project. It joins the kit library by SKILL.md rule 8.

### 5.5 Tags
A small parallelogram (`14,2 56,2 44,38 2,38`, 58 × 40):
- **check** = lime fill with a dark check (good, yes, supported).
- **x** = `dark` fill with an ink X (no, failed, not needed).
- **plus** = lime fill with a dark plus (add, follow).

Tags pop on the spoken key word.

### 5.6 Label plate
A flat bar 68px tall: `hi` fill, 2.5px ink outline, square corners, Inter 600 30px all caps with 22px left padding, and a tag on the right. Use it for feature lists, checklist rows and trust points ("NO SERVER ✕", "RUNS ON YOUR PC ✓"). Standard widths are 500px (centred at x 290) or 616px in checklist rows.

### 5.7 Screenshots and product images
- Real product images and screenshots (app UI, README diagrams, docs pages, demo frames, example outputs) can appear in how it works, the extras and the CTA, wherever they explain the beat better than a drawing, alone or combined with iso objects, plates and labels.
- **Not in the hook, twist or meet scenes (before ≈ 12s; 6.0):** a dense page during the opening is a reason to swipe. The exception is a frame of real footage that *is* the hook or twist result (a demo frame showing the result at its moment): crop it tight to the one thing it proves and keep it under 1.5s of reading.
- Each screenshot proves one claim: zoom onto the part the line names (`zoomIn`, a trim box on the word) rather than showing a whole page to read.
- Show the real UI, flat and frontal, inside a plain **2.5px ink outline**. No shadow, rotation, perspective or rounded corners.
- **Title bars:**
  - **Allowed:** the app's own title bar when it is part of the captured image (the screenshot includes the real window chrome).
  - **Not allowed:** any title bar drawn by the reel above or around a screenshot: the drawn window bar (46px bar, ring dots, a title), a thin-line bar, a strip of dots or fake traffic lights, a fake URL bar. A screenshot always sits in the bare outline (`screenWin` when screens push or zoom inside it, `shotBox` or `ph` for a still); its own UI is the frame.
  - The drawn window title row (5.9 `win`, or the old `appWin`/`appWinC`/`agentWin`) is only for drawn app interfaces, never for a real screenshot.
- **GitHub social card as the hook:** `https://opengraph.githubassets.com/1/<owner>/<repo>` is GitHub's own 1200 × 600 card for the repo (name, description, contributors, issues, stars, forks, owner avatar). For a "This GitHub repo…" hook, show it at full field width with the repo name blurred so the name is the mystery the reel answers (WORKFLOW 4.1). Check it is the card for *this* repo: a card from a sibling repo looks identical but carries the wrong description and numbers. No trim box over it.
- **Full-bleed README:** a 9:16 capture of the README, 1080 × 3400 (WORKFLOW 4.1), may fill the whole screen edge to edge in its own scene, without an outline, and scroll slowly (7 "slow scroll"). The captions sit over it.
- Pages are captured light or dark as they appear; never recolour a screenshot.
- Size them to read on a phone: at least 420px wide for an app panel and the full field width (964px) for a web page.

### 5.8 Crafted objects (Anatomy kit)
For the one object a beat is *about* (the product's engine, the thing that routes, stores or switches), draw a crafted object instead of plain boxes: a real piece of hardware made of parts, whose mechanism shows the idea. Examples: the router board (solution) and the rotary selector (switch) in `kit/examples/crafted/`. Worked example: `kit/examples/crafted/` (drop-in replacements for v4's 04/05 scenes; they read `kit/examples/v4/_plan.cjs`).
- **Geometry:** `kit/scripts/lib/anatomy/iso-kit.mjs` (from the Anatomy skill, MIT, `LICENSE` beside it) through the adapter `anat.cjs`. `L.anat(ox, oy, u)` returns `{at, slab, cyl, gland, screw, tick, circ, topM, ink, solid, K}`. Its camera is set so `at([x, y, z])` equals `make(ox, oy).P(x, y, z)` exactly at u = 1, so crafted objects, boxes and tubes share one projection. `u` scales the object; strokes stay at the identity weights.
- **Parts vocabulary:** rounded-plan slabs with a 3px bevel, feet or standoffs, a side seam, screws, vent slots, top-face traces, glands (port nozzles with a dark bore), lamps, detent ticks, a knob with grip ring and pointer, a chip with pins and the product mark (Inter 600). Keep it to what a manual drawing would show; every part should be explainable.
- **Tones (flat, 3-tone, as 5.3):** the lit side `g300`, the shade side `g500`, tops `g100` (`g500`/`g900` for small dark parts), recesses `g900`. Outline and creases in ink at 2.5px, bevel and detail lines at 1.25–1.5px. Each flat layer is stroked in its own fill at 0.6px so no seam shows.
- **The object is the explanation:** every tube starts or ends on one of its ports (`ports`, `top`, `sock` points), never on a blank face. **One lit part:** each port has a lamp (dark well + lime cap at opacity 0); only the active route's lamp lights, on its word. It is the frame's one accent with the lime tube.
- **Library:**
  - **Rotary selector** (`selector(id, ox, oy, u = 1.3)`): base on feet, housing with two output glands (port 0 lower-left on +y, port 1 lower-right on +x), a lamp each, detent ticks, collar, knob with pointer, input coupling on the axis. Returns `{svg, parts (5, bottom-up), top, ports}`; pointer `#id-ptr` (`gsap.set(svgOrigin "0 0")`, rotation 0 = port 0, −90 = port 1), lamps `#id-lp0/1`. Use it for a choice, a switch, a config value that picks a route.
  - **Router board** (`board(id, ox, oy, mark, u = 1)`): standoffs, bevelled board, vents, screws, traces, a marked chip, capacitors and an input socket, three output glands with lamps (two on +y, one on +x). Same footprint as `adapter()`; `(ox, oy)` is the back corner. Returns `{svg, parts (3), sock, ports}`; lamps `#id-lmp0..2`. Use it for an engine, gateway or router that fans one input out.
  - **Storage cabinet** (`rack(id, ox, oy, u = 1)`, placed with `rackAt(id, cx, base, u)`): a server rack. Plinth on four levelling feet, bevelled body, on its +x side a seam, vent grille, lower panel and screws; on its front (+y) a door frame with a status panel (lime bar + lamp `#id-lmp`) and 2 × 6 drive sleds (recess, handle, LED, one lit); a separate top cover with a cable-entry gland and screws. 240 × 170 × 340 at u = 1 (u 0.72 for the one shared database, 0.48 for three side by side, 0.34 for a small one beside other objects). Parts bottom-up: `#id-p0` (feet, plinth, body, side), `#id-p1` (front), `#id-p2` (top cover). `rackAt` places it by screen centre x and the body's front-bottom y and returns `top` (lid centre: lanes end here), `front` (front-bottom corner: an implode seed or the start of a silhouette drawn by sparks), `box` (for `boxes`) and `m` (points on it). Use it for a database, storage platform or server. Motion used with it: `assemble(q(parts), at)`; an exploded view (front out along +y, cover up) for "rethink how it's stored"; a shrink-and-split into three smaller cabinets that slide apart under their lanes (with `stretch` on the lanes) for "separated"; a second cabinet dropped onto the first's lid for "scale capacity".
- **Motion:**
  - **Assemble bottom-up:** the parts drop in order (y −34…−40 → 0, 0.25–0.3s `E.out`, stagger 0.045–0.06s), each with a **short** opacity fade (0.08–0.1s). A long fade shows the parts beneath through it. `assemble(q(parts), at)` does exactly this (and `dropIn(sel, at, o)` for one element or a sheet).
  - **Mechanism:** a knob turns one detent (−90°, 0.3s `E.inOut`, no overshoot); the old lamp goes out as it leaves, the new lamp and lane light as it arrives.
  - **Packets** drop into the input (socket or cap), hide, then a new cube leaves by the selected port.
  - **Exit:** the parts lift top-first (`stagger from: "end"`, y 0 → −24, `E.in`) while the object's wrapper group fades as one, so it never goes see-through.
- **Never take from Anatomy:** its halo or blur, its CSS classes, its mono font, its cards and labels, `lathe.mjs` (not shipped). The identity stays ours.

---

### 5.9 Drawn app UI (light replica: `kit/scripts/lib/light.cjs`; dark pieces: `kit/scripts/lib/ui.cjs`)
Every app window the reel draws (the product's own app, a downloader, a dialog, a dashboard, a job board, the app a tool builds or clones) is the **real interface with real contents** taken from the README, the docs or the product's site: real file names, real numbers, real buttons, real settings. Never grey placeholder bars or empty boxes. The reel's own frame (grid, captions, plates, kinetic labels, tubes, screenshots, CTA) keeps the identity above.

**The default, every reel:** whenever the reel makes custom UI,
- **Make it a real replica, simplified.** Look at the product's real UI first (its site's product shots, the README screenshots, a capture) and redraw that interface: its layout, its title row, its rows and columns, its badges, its primary button, its colours and its wording. Keep only what the line needs; it is a close replica, **not as detailed as the real one** (fewer rows, fewer toolbar icons, no tiny chrome), so it reads on a phone.
- **Draw it in light mode,** even when the reel's page is dark and even if the product's default theme is dark: the product's light theme if it has one (read its colours off its light screenshots), else neutral white cards. Build it with `light.cjs`: `const F = require("../lib/light.cjs")(L, { acc: "<the product's primary colour>", ... }), C = F.C;`.
- **Use the cursor for every click and drag** in it: `F.cursorSvg(id)` in `.lift`, `F.clicks(id, from, pts, out)` (points `[x, y, at]`, or `[x, y, at, "drag", x2, dur]` for a handle or slider), and `F.press(sel, at)` on the clicked element. The click lands on the word that names it; the thing clicked then changes state (a toggle flips, a selection slides, a button's text rolls, a paused download resumes). The cursor glides in from the bottom right and fades out before the cut.
- Real screenshots (5.7) stay real; this applies to what the reel draws itself.

- **Surfaces (light):** white `#ffffff` cards, 14px radius, a 1.5px hairline (`hair()`, inset, no outer shadow), a 56px title row with the window's icon (or the product's logo) and title on the left and a close cross on the right, a 1.5px rule under it. Soft fills `#f5f6f9` for nested cards and tracks, near-black `#15171d` headings, `#3d414b` body, `#686d7b` muted text. Radii: cards 12–14, buttons and inputs 8–10, badges 6–7, pills 9999.
- **Colour (light):** the product's own accent (`C.acc`) on the one primary button per view, the selection, progress and the click ripple; status as the product shows it (green "Resumable" / "Completed", orange "Paused"). Parallel lanes, threads and segments take the data palette `F.PAL` (section 2).
- **Pieces** (API.md "Light replica UI"): `win`, `mframe`, `bar` (+ `sxInit`), `badge`, `chip`, `tag` + `tagRow`, `tile`, `btn`, `toggle`, `okDot`, `swapTxt`, `ico` + `I`, `cursorSvg` + `clicks` + `press`, `PAL`.
- **Icons and logos come from the thesvg MCP** (WORKFLOW.md 4.3): brand marks with the default `kind`, UI glyphs with `kind: "ui"`, `look: "outline"`, saved to `assets/logos/` and `assets/icons/`. Don't hand-draw an icon the MCP has; the kit's `I` paths are the fallback only.
- **Colour-coded tags** (`tag` / `tagRow`): a 40px chip with a 2px outline in its colour, that colour tinted 13% as the fill, and ink text in the mono face at 590. Give each item its own colour (sites: youtube `red`, vimeo `cyan`, twitch `violet`, soundcloud `orange`; colours from `TAGC`), plain values `grey`, and the selected one a stronger tint (`{ tint: 30 }`, e.g. `8K HDR` in `indigo` after `1080p` and `4K`). Use them for sites, sources, formats, qualities, file types and model names: a row of them reads as "many supported" at a glance. Motion: `pop` each tag on the word that names it, or one by one 0.1–0.2 s apart after a count-up ("1,800+ sites"); the selected value pops last, on its word ("8K"). A small grey label (`Supported sites`, `Quality`) can sit to their left or above them.
- **Cuts:** hand off between these windows with `F.mframe` (white + hairline); across a cut to a dark page or a dark screenshot, give both sides' frames the dark page's colour (`F.mframe(id, "#08080a", "#2a2b31")`) so no white flash shows at the cut.
- **Gotchas:** a fill whose scale animates starts with `--sx:` (not `transform: scaleX()` in its CSS, which trips `gsap_css_transform_conflict`), and the scene's anim starts with `F.sxInit(p)`. A count-up in a readout (percent, connections, a site count) tweens a proxy and writes the value in `onUpdate`; right-align the digits so the units beside them never move. Leave 0.2 s between one drag's release and the next press (`overlapping_gsap_tweens`).

**The dark pieces** (`ui.cjs`, the interface guideline `kit/InterfaceDesignGuideline.md`) are kept for their mechanics (grow open, rebuild, compare slider, scan line, tab slide) and for a UI that only exists in a dark theme:
- **Surfaces:** windows are obsidian `#161718` cards with a 12px radius and a 1.5px `smoke` hairline (inset shadow, no outer shadow), a 48px title row (three dots, centred grey title); nested cards are carbon with a graphite hairline. Radii: cards 12, buttons and inputs 8, badges 6, pills 9999.
- **Type (both kits):** the guideline's web sizes × 1.5 (body 21–24px, labels 19–20, headings 30–36, readouts 56–64), Inter 400/510/590 with `cv01`/`ss03`/`zero` (in a style attribute use single quotes: `'cv01' on`; double quotes end the attribute and silently drop every style after them), white headings, mist body, fog muted text (never `ash` for text: it fails contrast). Code, commands, file names, schema fields and IDs in the mono face. Spaces inside typed text need `white-space: pre`.
- **Colour:** acid lime `#e4f222` only for the one primary action per view (Confirm, Get started) and active indicators (the tab underline, a selected row's bar); status as the guideline's badges and icons (green done/passed/connected, coral fail/urgent/out of scope, iris and lavender tags and selections). The reel's lime stays on its own elements (tags, tubes, captions).
- **Pieces** (API.md "Drawn app UI"): `win`, `card`, `input`, `btn`, `pill`, `badge`, `status`, `toggle`, `kbd`, `chev`, `ccWelcome`/`ccInput`/`ccLine` (Claude Code), `booking` (a booking app with real states, an example of building a product's UI), `compareFrame`, `scanLine`, `wireSvg`, `chrome` + `grow`, `mframeL`.
- **Motion:** a window's frame can grow open (`chrome` + `grow`: an svg rounded rect whose attributes tween, under a bare `win` layer whose `clip-path: inset(... round 12px)` and `y` follow it); never tween `top`/`height`/`left`/`width` (the check fails them as non-transform motion). Cross-cut handoffs between drawn windows use `mframeL` (the lib's morph frame in obsidian + smoke). A UI can **rebuild** part by part (`wireSvg` + `rebuild`: each part's rounded iris wireframe trims on, then its contents wipe in), and panes push inside one window under a tab strip whose lime underline slides on each word.
- Worked example: `kit/examples/replica/` (Claude Code with the eleven commands, a booking app and its clone, recon.md, a tabbed build window, a test runner and compare slider, a review analyser, a landing page).

### 5.10 Lit tier (`kit/scripts/lib/lit.cjs`, examples in `kit/examples/lit/`)

A reel is **lit** when its direction brief says `Render tier: lit` or `Style: lit world` (0.3; reel-direction `references/lighting-materials.md`). Then its **hero objects** are lit, made of a named material and filmed, and the bans on gradients, shadows, glows and highlights in sections 1, 5.3 and 9 are lifted **for those objects and their grounds only**. A reel with no brief, or a brief that says `line`, is built in the line world.

**Defaults a lit reel keeps unless its brief says otherwise:** Inter, the lime accent for the reel's own signals, the frame chrome (dropped in the lit world, 0.3), safe areas, the motion bans (7) and the light-replica rule for app UI (5.9). **Always fixed:** the core rules (0.1). Supporting parts (leader lines, caps labels, tags, plates, tubes, packets) stay line work so the lit heroes stand out; on a light ground they are drawn in `M.INK`. Screenshots keep their outline and are never recoloured or shadowed.

**What changes:** a lit object has **no ink outline**. Its edge is its rim pair.

- **One light rig.** The key is upper-left for the whole reel: faces that look up or left are lightest, faces that look down or right darkest; every bevel carries a light line on its top and left and a dark line on its bottom and right (`M.face`). Shadows fall down-right, the same offset for every object. The only saturated light is a practical one that belongs to an object (`M.lcd`, `M.lamp`, a screen).
- **Material cast** (`M.MAT`: gold, goldBrushed, steel, aluminium, gunmetal, plastic, glass, white, paper, pcb; `M.enamel(col)` for any identity colour; a reel adds its own with `{ mats }`). Each hero object is one or two materials from the brief's material cast, chosen for what the object means in the script, and it never changes material. Use 5–6 materials at most. Different materials in one frame must look different under the same light.
  **Material meanings** (pick by what the object stands for; the look comes from `M.MAT`, never retype its values; `pool` = the `pool` option on a dark ground, the kit default is white):

  | material | stands for | glossy (sheen OK) | pool |
  |---|---|---|---|
  | `gold` | the hero result, the win (once per reel) | yes | `#d3a224` |
  | `goldBrushed` | an award, badge, plaque, medal | yes | `#c89a1f` |
  | `steel` | hardware: plates, rails, rows the product builds | yes | `#868a94` |
  | `aluminium` | device bodies, bezels, frames, viewports | no | `#cfd2d8` |
  | `gunmetal` | machine blocks, the system core, count plates | no | `#5c5f67` |
  | `plastic` | a generic or cheap device, the old way | no | `#62656e` |
  | `glass` | screens, dark UI slabs, list rows | yes | `#545862` |
  | `white` | tiles and cards on the light studio | no | (light ground) |
  | `paper` | documents, receipts, file cards | no | `#ece8dc` |
  | `pcb` | boards, chips, electronics | no | `#1f6a45` |
  | `M.enamel(col)` | a concept's identity colour (brand tile, platform part, accent) | yes | `col` |
  | reel `{ mats }` | the product's own object vs the competitor's (e.g. a glossy brand-colour mat vs a matte slate one) | as defined | its mid tone |
  | ghost outline (no material) | not there yet / not drawn: 1.5 px `rgba(214,218,226,.26)` border, no fill, no shadow | no | none |
- **Thickness and parts.** `M.slab` gives a bevelled plate or body with a `depth`; fill it with the parts a real one has: `M.screws4`, `M.vents`, `M.recess`, `M.engrave`, `M.lcd`, `M.lamp`. A hero object with no visible side or part is a picture of the object.
- **Contact by ground** (`ground` option of every lit object, `M.contact`): `"dark"` = a soft pool of the object's own colour, plus `M.mirror` for a hero that holds on a glossy floor · `"page"` = one drop shadow down-right · `"studio"` = a tight contact shadow plus a wider faint one down-right. A lifted object's contact widens and fades; a landed one tightens. This replaces the ink contact line of line reels.
- **Ground plan** (`M.ground`): `"dark"` (the page with a soft lift behind the subject), `"haze"` (the hook: a haze in the hero's colour and a floor line), `"page"` (off-white with the grid: diagram scenes of the light world), `"studio"` (a studio sweep with a horizon: object scenes of the light world). The brief says what each world means and when it switches. **Light grounds fill the whole frame, captions included:** the scene returns `capLight: true` (or `[[t0, t1]]` in scene seconds from a ground switch on) and the captions turn to dark ink over it on the frame the ground changes (8; the build fails without it). A light ground covers the frame chrome's scene bars while it is up. Consecutive light scenes return `fade: false` so the dark page never flashes between them. Labels and leaders on a light ground use `M.INK`.
- **One lit subject.** In every frame one object is the subject: its lamp or display is on (`M.lampOn`) or a quiet halo sits behind it on a dark ground (`M.halo`); the rest go to 45% and a 6 px blur (`M.dim`). One glow at a time: the old one leaves (`lampOff`, `undim`) as the new one arrives. This is the one place blur is a look at rest. **No floor outline:** never draw a coloured ring round a subject's footprint.
- **Identity colours.** Each concept in the script keeps one colour for the whole reel (from the product's own palette or the data palette, 2): on its object's enamel or display, its label, **and the caption keyword box when its word is spoken** (`"col"` on that keyword in `reel.json`, section 8). Keywords with no concept colour keep the default box.
- **Charts are objects.** A bar is `M.cyl` (a shaded cylinder with a cap, grown by `M.growCyl`) or `M.bar` (a glossy flat bar, `M.growBar`), in the identity colour or material of what it counts, with its number counting on twos beside it and its real source named. Where the brief says so, the counted objects themselves fly in and stack as the bar. The result appears once as `M.word3d`.
- **The phone** is `M.phone`: a lit handset with a light screen holding the product's real UI built with `light.cjs`, operated step by step; a tap is `M.touch` + `M.touchAt`, and the control answers on the press frame. It is a mass object (light, glass): it lands, it is never faded in. (`phoneFrame` remains the line-tier handset.)
- **Coins and discs** (`M.coin`) are for whatever the reel counts (a token, a credit, a star, a file). Marks on the face use dark `on` ink unless the face is dark enough for white at 3:1.
- **Text on lit objects must pass the contrast check** like all text: `M.engrave` prints light on dark materials and dark on light ones (`on: "light"`).
- **Not content.** The examples and the reference reels behind this tier show how to light and film an object. Each reel's objects, metaphor and numbers come from its own repo and script (SKILL.md rule 2 and 7).

## 6. Scene patterns (examples, not a mapping)

### 6.0 The first 12 seconds
The script comes from `/repo-script` in a fixed order: **[Hook] → [Twist] → [Meet] → [How it works] → [Extras] → [CTA]**. The opening is where viewers skip, and skips cost views, so the visuals at 0–12s carry the reel.

- **Hook scene, frame 0:** the hook's main object, and its number if the hook has one, is on screen by **0.5s**. Either it's already drawn at frame 0, or its entrance completes by 0.5s. Only secondary parts may draw in after: leaders, labels, tubes, packets, a second object. Never open on an empty grid that draws itself in.
  - `verify.mjs` measures the share of the field that is line work at 0.5s and fails below **1.5%** (the frame-0 check, WORKFLOW 10). Reels that open full sit at 2–4%.
- **Twist scene (≈ 4–10s):** the twist is the most surprising true fact, and it decides whether viewers stay through the costliest stretch. Show it as **proof drawn as a mechanism or a result**, not as a screenshot (the "twist" pattern below).
- **Meet scene (≈ 1.5–2.5s):** Meet is one short clause ("Meet <name>, a free, open-source app."). Its scene is a quick name reveal that hands straight into the how-it-works scene (the "meet" pattern below). **No README, web page or dense screenshot before about 12s.**
- Real screenshots belong in how it works and extras, as proof (zoomed onto the part that shows the claim, 1.5s or less of reading time), and in the CTA.

These are worked patterns. A beat may use one, combine two, or use a new layout entirely, as long as it keeps the core rules (0.1), the centring and the no-overlap rule (section 4). A pattern a reel invents joins this table by SKILL.md rule 8.

| Type | Example line | Layout |
|---|---|---|
| **hook** | "Wi-Fi + mobile data on your PC" | Two source objects at the top (left/right), a "+" between, lime block arrows converging on the user's device below. Margin labels with leaders. **The main object and the hook's number are on screen by 0.5s (6.0).** |
| **twist** (6.0) | "They can download it right in their browser"; "keeps the model on your SSD instead of RAM" | The hook's object stays or match-cuts into the scene; the surprising fact lands **as a visible result or mechanism**, on its word. Examples: a browser window on the receiving phone fills with the file while an "APP" plate gets an X tag; the model cube sits on an SSD while a RAM stick stays empty, then only a few expert cubes light up; two 10 Mbps bars add up to a lime 20. One idea, built in 1–3 moves, no screenshot. |
| **meet** (6.0) | "Meet <name>, a free, open-source app." | A quick name reveal of about 1.5–2.5s: the product's logo or app icon (`assets/logos/`, or a crafted mark) with a name plate (`plateIn`), and an optional "FREE · OPEN SOURCE" caps label, centred in the field. On the next line's first word the plate or icon match-cuts into the first object of how it works (its window, device or engine). No README, no web page, no feature plates. The features are said and shown in how it works. |
| **mechanism** | virtual adapter catches all traffic | 2–3 app windows at the top, a central "engine" object (board or chip), tubes from the apps into the engine, packets flowing, then outputs to the destinations below. |
| **decision** | picks the network with the most speed | Input window → engine → two branches; gauges under each destination; packets go to the better branch and its tag pops; the gauges update. |
| **math / compare** | 10 + 10 ≈ 20 Mbps | Two isometric bars with numbers above, a "+", a lime block arrow, then the combined result bar in lime. |
| **reliability** | checks every 5 s, one drops | Engine at the top, three lanes with probes, a stopwatch sweep, check tags per lane; the failing lane greys to 30% opacity and its tag flips to X. |
| **checklist** | speed tests, YouTube, Steam… | Rows of icon tile + plate, one row per spoken item, check tags popping on the word. |
| **payoff** | download gets faster | Download window with a rate readout and progress bar, many lime lanes fanning to the sources, a "GETS FASTER" plate. |
| **two ways in** | pick tools yourself, or tell the agent | Split / compare across the centre grid rule (x 540): left a Workspace window (tool picked with a highlight box, sliders move), right an Agent chat (request types in, reply ticks). One caps label under each column. |
| **input → real result** | upload a video, choose a language → subtitles, dubbing | Inputs at the top (media card, a window whose value flips), tubes merging into the real product screenshot below, packets flowing in, highlight boxes landing on the result tabs on their words. |
| **two-way sync** | agent and workspace stay in sync | Real agent panel above, drawn Workspace window below, two tubes between them: packets run down one (the agent's change moves a slider) and up the other (a cursor drags a slider by hand); on "sync" the panel's synced rows get highlight boxes and an "In sync" plate ticks. |
| **version history** | every change saves a new version | Version layers drop onto a stack one per change, the new one gets a tag; on "compare" the stack explodes along z so each version is visible, with NEW / EARLIER leaders. |
| **trust + CTA** | no server, no account / comment | Beat A (optional, only when the CTA line names trust points): 2 X-plates + device + 1 check-plate. Beat B: CTA frame (section 6.1), Comment mode by default. |
| **match-cut chain** | the whole reel | No scene fades out: each scene's main window shrinks or grows into the next scene's first object (window → window, window → plate, plate → lane end). The cuts are planned in one place (`_plan.cjs`, section 7 "Handoffs"). |
| **value switch** | change `codex` to `claude-code` | The real request field types the first value and traffic runs down its lane. On "change" the value backspaces and retypes, the lime lane retracts and redraws to the new target, its tag moves, and a trim box rings the field on the word that names it. |
| **split → merge → grow** | each session gets its own workspace | One plate splits into three (y steps of 210) that each get an arrow and a sealed workspace. On the next clause they merge back, and the survivor's outline grows into a window (an in-scene morph) that then fills on its words. |
| **screenshot push** | slides, spreadsheets, dashboards | One window holds several screenshots. On each spoken item the current one pushes out left as the next enters from the right (one 0.4s `E.inOut` move, motion-blurred), while a 2×2 checklist fills in below. |
| **converge into one place** | brings Claude Code, Codex, Copilot into one place | The real app window sits in the field; a logo tile pops on each spoken name and drops a lime tube into the window. On "into one place" every tile flies into the window's centre, shrinking and accelerating in (`converge`), and a trim box lands on the real UI that proves it (the tab strip with both agents side by side). |
| **push in on the proof** | give different agents different tasks | A real chat screenshot in a screen window; the screen zooms inside the fixed frame onto the lines that show the claim (two `create_agent` calls), a trim box draws round each on its words, then the zoom eases back out before the next beat builds below. |
| **branch rails** | separate Git worktrees, different branches | A MAIN rail trims on left to right, its commit dots popping as the trim passes; two branch rails fork off into two sealed workspaces. The plates get their real names (issue numbers) on "different branches", a dashed bridge between the branches gets an X tag, then lime changes flow down each branch into its own box and each gets a check. |
| **detail lens** | check their progress | A trim box draws on a small region of a screenshot (a phone's Working list), then its outline lifts out as a morph frame and opens into a magnified inset beside it (`lensIn`), with a kinetic label. It closes back (`lensOut`) before the next beat. |
| **stretch tether** | manage them from your phone, even when you're away | Desktop window above, phone below, tied by a live lime tube with pulses. On "away" the phone slides off to the side while the tube re-routes with it, still pulsing (`stretch`), and a dimension line measures the gap with a label (AWAY FROM YOUR DESK). |
| **implode to a seed** | "But here's the catch" | A turn in the argument. The whole frame shrinks into one lime point at the cut and leaves it there as a seed. The next scene opens on that seed: it pings, and sparks draw the scene's first object out of it (two halves of a silhouette, up both sides), which then assembles inside the outline. Worked example: `kit/examples/uncensored/` (08 → 09). |
| **repo card hook** (**not a default**) | "This GitHub repo…" | GitHub's social card for the repo fills the field width with the repo name blurred (the mystery); on the next clause its frame morphs into the first app window (5.7). `/repo-script` no longer writes "This GitHub repo…" hooks without a number right behind, and a card is a dense screenshot at 0–4s (6.0): use it only if the user asks. |
| **full-bleed README scroll** (**not before ≈ 12s**) | "the full README" | The previous window's frame grows to the whole screen and lands as a 9:16 README capture, edge to edge; it scrolls slowly down the page through the line and settles on a section (the commands table), then empties to its frame, which shrinks into the next window. No longer a meet scene (6.0); it can still prove a point in how it works or the extras. |
| **rebuild beside the original** | recreate almost any app, and even improve it | The original app's real UI on the left; your version on the right rebuilds part by part (wireframe, then contents); on "improve" it gains a row the original lacks. |
| **sources into one document** | studies public pages, screenshots and user flows | An agent session at the top logs each read; three real source windows hang off it by tubes on their words (a scan line reads the screenshot); on "understand" they converge into the output document, whose numbers count up. |
| **tabbed build window** | plans the architecture, recreates the design, builds the frontend, connects the backend | One window with a real tab strip; the lime underline slides to each tab on its word as its pane pushes in (schema, tokens, the rebuilt UI, connected services). |
| **compare slider** | compares your version against the original | Original and yours share one card; a divider with a round handle sweeps across so yours replaces the original strip by strip; parity readouts count up and fail marks land on what is missing. |
| **complaint → fix rows** | discover what people hate… build something better | Ranked complaint rows with coral badges; on the turn each row's text rolls to its fix (`swapName` ids `-a`/`-b`/`-tag`) and a green Fix badge pops. |
| **scale dive** | "inside each chip are thousands of cores" | One continuous zoom (`scaleDive`, 0.2) from the product to a part to the detail the line names, 3–5 levels at about 0.4s each, each level fading in at the centre of the last, landing on a clean diagram. Once per reel. Run it backwards as a pull-out to show where a detail sits. |
| **whip-off + push-in** | "but the real trick is the cache" | What the line leaves behind whips off sideways (`whipOff`) while the camera pushes in on what stays (`pushIn`, 1.3× at most). The quickest way to change subject without a cut. |
| **tool tour in one window** | editor, terminal, code diffs, pull requests, all in one interface | One wide screen window, a 2×2 plate grid below. Each tool's real screen pushes in on its word (`pushScreens`) and ticks its plate; on the diff and the PR the screen zooms into the named region (the code, the passing checks). On "all in one interface" it eases back out and a trim box draws round each pane of the one app. |

A scene can hold two beats (A then B). The outgoing beat exits in 0.13–0.2s (or whips off) as the next beat enters; the grid stays. In a match-cut reel the outgoing beat clears with exits instead (`kout`, `wipeOut`, `untrim`, `away`), so the morph frame is the last thing standing.

### 6.1 CTA frame (fixed layout, last scene)
**Every reel (core rule 7):** the CTA scene is `L.ctaScene` (or `L.ctaCut`) exactly as the kit builds it. Add nothing to it: no product logo landing, no bookend props, glints, blinks or other extra effects. (A storyboard the user hands over with its own CTA is followed as drawn: WORKFLOW.md 6.0.) The only thing a scene file may add is the transition in (`flash` + `whipIn`, `zoomFrom`, `seedIn`) from the previous scene.

The CTA line comes from `/repo-script` and is always `Comment "{KEYWORD}" and I'll DM you the GitHub repo link!`, spoken once as the last line. **Comment mode is the default** (`reel.json` → `cta.mode`, default `"comment"`).
- Repo page screenshot, full field width (x 58, 964px wide, top ≈ 370), ink outline only.
- **Comment mode (default):**
  - "Comment **{KEYWORD}**" (top ≈ 922), with a lime underline bar (dark edge) wiping in under the keyword.
  - The keyword is read from the CTA line (`Comment "SEND" …`) or set as `cta.keyword`. The build throws if neither has one.
  - No URL plate: the link goes out by DM.
  - Comment button (420 × 92, top ≈ 1034, centred). State A has an ink fill, dark "COMMENT" text and a lime plus tag. State B has a dark fill, ink "COMMENTED" text and a lime check tag.
  - Beat B starts on the word "Comment" (`cta.follow` overrides the word).
- **Follow mode** (`cta.mode: "follow"`):
  - URL plate (top ≈ 910): `github.com/<owner>/<repo>`, sentence case.
  - "Follow for more **useful tools**" (top ≈ 1012), with the underline under "useful tools".
  - Follow → Following button (top ≈ 1124).
- **Both modes:** a cursor glides in from the bottom right and clicks (the button scales to 0.95 and back). The cursor rests on the button's bottom-right corner, never over the text.
- **Trust plates are optional.** A one-line CTA has none (`trust: []`, `device: false`, the scaffold default) and uses `L.ctaScene`. `L.ctaCut` needs at least one trust plate, because the inbound handoff lands on it.
- **v4 CTA motion** (`L.ctaCut`, the same layout and config as `L.ctaScene`, with or without a device; `kit/examples/v4/08-cta.cjs` is the hand-written original): the previous scene's window lands as the first trust plate (it rises its name in). With a device, it slides in after the top plates and its glyph draws; the last plate sits under it. Each later plate wipes in on its word, and the Terminal wipes in only on "Docker", with its command typing out under it. Nothing appears before its word. On "Follow" the plates and the code wipe out, and the Terminal's outline (with no Terminal, the first plate's) grows into the repo window (an in-scene morph). Then the URL wipes in, the follow line rises word by word, the underline wipes, and the cursor arrives on an arc (x `E.out`, y `E.outQ`) and clicks.

---

## 7. Motion language

- **Pace and the move list come first (0.1, 0.2).** Something changes every 0.5–0.8 s, nothing sits still past about 1.2 s (a hold on a key number up to 2 s), and moves use the move list's timings. The durations in the rest of this section are the kit defaults, which match it.

- **Easing set (v4, `E` in every scene timeline, `EZ` in the lib).** These are custom cubic Béziers whose y stays inside 0..1, so nothing overshoots. Use them instead of GSAP presets for all interface, type and camera motion. Objects with mass move by physics instead ("Mass objects" below).

  | Ease | Control points | Use |
  |---|---|---|
  | `E.out` | 0.16, 1, 0.3, 1 | UI entrances (slides, wipes, pops, kinetic words) |
  | `E.outQ` | 0.22, 1, 0.36, 1 | softer settles (fills, the cursor's y) |
  | `E.inOut` | 0.65, 0, 0.35, 1 | parts moving between two rests (splits, merges, pushes, in-scene morphs) |
  | `E.in` | 0.55, 0, 1, 0.45 | exits (they accelerate away) |
  | `E.ramp` | 0.8, 0, 0.2, 1 | speed-ramped match cuts (slow, fast, slow; the cut sits near peak speed) |
  | `E.cam` | 0.45, 0, 0.55, 1 | camera and parallax |
  | `E.flow` | 0.4, 0, 0.2, 1 | trim paths and tubes drawing on |
- **Build, don't bounce.** Objects assemble the way a manual would show them. (Interface never bounces; a mass object that is dropped or thrown may rebound by physics, below.)
  - **Isometric slide-in:** from x +40, y −23 (or along the matching axis), opacity 0 → 1, 0.3s `E.out`.
  - **Windows and screenshots:** a clip wipe (`wipeIn`, 0.3s `E.out`), or a rise y 40 → 0 with opacity.
  - **Labels:** kinetic labels rise word by word in their masks (`kin`, 0.3s `E.out`, a stagger of 0.05s, or the gap between the spoken words), or fade up 10px over 0.25s. Leaders draw on in 0.32s and their arrowhead pops at the end. They leave with `kout` / `unlead`.
  - **Plates:** `plateIn`: the frame wipes in and the name rises in its mask 0.1s later.
  - **Tubes:** both strokes draw on together, 0.3–0.4s `E.flow`, and retract with `untrim`.
  - **Tags:** pop scale 0.6 → 1 with opacity, 0.2s `E.out`, **on the spoken key word**. They leave with `unpop`.
  - **Block arrows and underline bars:** wipe in from the tail (scaleX 0 → 1), 0.25–0.3s, and leave with `unwipe`.
- **Mass objects (physics).** Anything that falls, is thrown, dropped, slammed or knocked as a physical thing (props, cubes, crates, devices, a logo tile used as an object, a big number that slams down) moves by the physics in reel-direction's `references/physics.md`, and only those objects may overshoot, because the overshoot comes from the collision, not an ease. Interface and type (windows as UI, buttons, plates, labels, tags that pop on a word, captions) and the camera stay calm with the `E` set. How it arrives decides it: a tag that pops on its word is interface; the same tag knocked off a shelf is a mass object.
  - **`land(sel, at, { mass, dy, dx, rigid })`**: falls `dy` px under one gravity (6000 px/s², `power1.in`, so a taller drop takes longer), stretches into the fall, squashes by class on contact, rebounds (light 0.28 × the height, up to 2 hops; medium 0.15, 1; heavy 0.06, 1; none under 3 px) and settles. `dx` throws it in from the side on a parabola. `rigid: true` caps squash at 2% (metal, glass). Returns the contact time: put dust, a glint and `kick` on it.
  - **`kick(p, at, px)`**: one damped camera dip on a medium (2 px) or heavy (4–6 px) impact. It is not a shake: one per impact, never on interface.
  - **Drop dust (the default drop; core rule 6).** When something is dropped (a logo tile, a store tile, a game card, a screenshot frame), it lands with a **white dust burst and no bounce**: `dust(id, cx, y, w)` in the html (after the object, at its contact edge) and `dropDust(sel, id, tc, { mass, dy, p, kick })` in the anim. dropDust is `land()` with `e: 0`, timed by its **contact frame** `tc` (put `tc` on the spoken word), then `dustAt` (14 off-white puffs and 6 ink streaks that kick 70–130 px out and up to 40 px and fade on twos over 10 f) and an optional `kick`. Dust and a rebound never go together: if it has dust, it doesn't bounce. Weight still reads: medium tiles squash 3% with a 2 px kick, heavy things ("like a rock") 1.5–2.5% with a 4–5 px kick. Dust may repeat on every drop of a reel (it is the house drop, not a rationed accent). Worked example: `videos/57gameclaimer` (Chrome / Firefox logos, the Epic / Steam / GOG tiles, the game cards, the Settings popup).
  - Still banned for mass objects: GSAP's `elastic` / `bounce` / `back` presets (their timing ignores gravity), shakes, spins, rotation entrances.
  - The direction brief gives each object its class and material (its "physics cast") and writes landings as `land <class> <material>` rows in its hit list.
- **Frame swap (screenshots).** To change from one screenshot (or drawn UI card) to the next, **move the frames, never slide the picture inside a frame**. `frameSwap(outSel, inSel, dustId, at, { p })`: the current frame slides out left tilting −7° (12 f, `E.in`) while the next frame, built at the same rect with its own `dust()` at its base, comes in from the right tilted +7°, straightens (9 f), drops 40 px and lands flat with dust and a 3 px kick. A frame that simply leaves (no next frame) slides out left with the same −7° tilt.
- **Frame drop (screenshot containers).** A screenshot container frame that arrives on its own (a popup the cursor opens, a real app window) drops into place: `frameDrop(sel, dustId, tc, { p })` falls 300 px under gravity and lands flat on the contact frame `tc`, no bounce, 1.2% squash, a dust burst along its whole base (`dust(dustId, cx, bottom, width × 1.05)`, drawn above the frame) and a 4 px kick. Anything that sits behind it (the icon it was opened from) is gone before it lands.
- **Packets** travel along sampled tube paths at an even pace (`ease: "none"`, keyframes with `easeEach: "none"`), looping a finite number of times. No infinite repeats.
- **Camera:** each scene makes one short eased move (default a 6px rise, `E.cam`) that settles within `L.SETTLE` (1.1s). On top of it a beat may **push in** (`pushIn`, 0.3–0.6s, 1.3× at most) toward its subject, usually as what leaves **whips off** (`whipOff`); both are on the move list (0.2). In a match-cut reel it starts when the inbound handoff lands and goes to that scene's `camEnd` (`P.cam(key)`). A scene without an outbound match cut clears with a 0.2s opacity fade at the end. The grid stays fixed underneath.
  - **Never crawl (line world):** a push is quick and then holds; a slow push or drift across a whole scene moves every 2.5px outline a fraction of a pixel per frame. The antialiasing shifts frame to frame, so the lines shimmer between ink and grey, and it is worst in Studio's scaled-down player. Measured: a still frame is pixel-identical frame to frame, while a full-scene push varies a border's brightness by about 8%. Parallax `drift()` is capped at `SETTLE` for the same reason.
  - **Exceptions:** the lit world (0.3) may drift gently across a hold, because rendered images don't shimmer. **Slow scroll:** a full-bleed screenshot (the 9:16 README) may scroll the length of its scene: one `y` tween on the image from its landing (+0.25s) to 0.4s before the cut, `E.cam`, about 1,400 shot px over 3s. It is a raster image with no drawn outlines, so it does not shimmer.
- **More approved primitives** (all eased with the `E` set, seek-safe, at the move list's pace; use whichever the beat needs):
  - **Typing / terminal reveal:** a line of text appears character by character or line by line (stepped `tl.set` or a clip wipe), with an optional block cursor in ink.
  - **Count-up:** a number in a plate or readout counts to its value (tween a proxy object and write the rounded value in `onUpdate`), ending on the word.
  - **Clip or mask reveal:** a shape or screenshot reveals behind a moving clipPath edge (left → right or bottom → top).
  - **Screenshot zoom and pan:** a quick push into one region of a screenshot inside its window (scale ≤ 1.6, 0.4–0.6s, `power2.inOut`), with a highlight box (2.5px lime outline with a dark edge, or an ink box) drawing on around the UI element being named.
  - **Value or state swap:** a field, chip or label flips from one value to another on the word (old fades out, new pops in), like the `harness_id` flip.
  - **Morph:** one diagram becomes another by moving its parts (positions, lengths, a path's points); no shape-tweening blobs.
  - **Split or compare:** the field splits into two columns (before / after, with / without) divided by a grid rule, built side by side on their words.
  - **Stagger grid:** many small identical items (tiles, cubes, rows) build in a short, even stagger (0.04–0.06s each).
  - **Split and merge:** one object divides into several (or several join into one) along tubes or arrows.
  - **Image swap:** screenshots in one window replace each other with a short slide (x 60 → 0, 0.25s), one per spoken item.
  - **Exploded view:** a stack of layers separates along z (bottom moves down, top moves up, the middle stays, so the stack's centre never moves), 0.45s `power2.inOut`, with leaders riding along with their layers. Open the gap far enough that no layer overlaps another (for a 300 × 200 layer, 266px of z apart).
  - **Drop-on:** a layer or part drops onto a stack from above (y −60 → 0 with opacity, 0.3s `power3.out`), one per spoken change.
  - **Drag:** the cursor appears on a slider knob and drags it; the knob, fill and cursor move together (one `x` tween each, same ease).
  - **Rebuild:** a drawn UI comes in part by part: each part's rounded iris wireframe trims on (0.32s, stagger 0.07s), its contents wipe in over it 0.22s later, and the wireframe retracts (`wireSvg` + `rebuild`).
  - **Grow open:** a drawn window's card grows from one size to another (or into another window) as an svg rounded rect (`chrome` + `grow`, 0.35s `E.inOut`) while its contents layer slides and unclips with it.
  - **Compare slider:** `compareFrame` + `slideCompare`: the divider sweeps across one card (about 0.8s `E.inOut`) and layer B replaces layer A behind it.
  - **Scan line:** `scanLine` + `scan`: an iris rule runs down a shot at an even pace (0.6s) and a wireframe lands on each part it passes.
  - **Tab slide:** a tab strip's lime underline slides to the tab named on the word (`x` only, 0.3s `E.inOut`) as that tab's pane pushes in.
  - **Scale dive** (`scaleDive(levels, pts, at, { step, k, back })`, move list 0.2): one continuous zoom through 3–5 nested levels, about 0.4s each. Draw each level at rest at its own size, centred on its parent's focus point; the helper grows each level by `k` about that point while the next grows in from 1/`k`, so the zoom never stops or cuts. It lands on a clean diagram (labels on, nothing else). No blur and no fade to black. `back: true` runs it as a pull-out. Once per reel, and it replaces a world flip or zoom-into for that cut.
  New primitives are welcome if they meet the same bar. They join this list by SKILL.md rule 8.
- **v4 motion layer (the scenes are in `kit/examples/v4/`):**
  - **Handoffs (object-based match cuts).** One object travels from screen rect A in scene N to rect B in scene N+1 as **one** eased curve (`E.ramp`) from `t0` to `land`. `L.handoff()` splits that curve at the cut fraction f, so scene N plays `seg(E.ramp, 0, f)` and scene N+1 plays `seg(E.ramp, f, 1)`, and position and speed match across the cut. Snap `land` to a music beat (`L.beatGrid(timing.beats)`, the grid `timing.mjs` writes from the track's `music.bpm`). Put the cut near peak speed (f ≈ 0.35–0.6) and keep each side 0.23–0.5s long.
  - **The plan.** All lifts, camera end states, handoff rects and times live in one file, `scripts/scenes/_plan.cjs` (`P.H.hN`, `P.R`, `P.cam(key)`, `P.side(...)`), so both sides of a cut read the same numbers. A scene asserts that its real layout equals the plan's rect and throws if it drifts.
  - **Morph frames.** For window → window (or window → plate) cuts, the outline itself travels: `morphCode(id, h, "out", at)` swaps the source for a morph frame in the stage's screen layer (`over`, above the camera). `morphCode(id, h, "in", 0, "#target")` lands it and swaps the real target in on the landing frame. Before the cut, the source's contents wipe out (`wipeOut("#win-c")`) so only the outline is left to pick up. A morph within one scene uses an `mframe` inside `.lift` with `mfSet` + `morph(id, A, B, at, dur, E.inOut)`.
  - **Carried elements.** A real element (a plate, a window) crosses the cut with `L.carry(sel, h, side, P.side(key, rect, side), at)`, which compensates for the camera so its screen path is exact. The cutting scene returns `fade: false`.
  - **Motion blur** (`MB()`, the `data-hf-motion-blur` attribute, runtime `assets/js/motion-blur.js`): 360° shutter, 12 samples, only on things that actually travel (morph-frame parts, carried elements, pushed screenshots, split sessions). It is never a static look. Its copies freeze the element's subtree when they attach and are hidden at rest. So an element whose contents animate is carried by a **static flyer**: an identical copy marked `MB()` that swaps in (`tl.set` opacity) at the handoff while the live one hides.
  - **Trim paths:** draw on with `draw()`, retract with `untrim()` (from start toward end, then hidden: a round cap still paints a dot at a zero-length dash). Always tween the `stroke-dashoffset` **attribute** (`attr: {"stroke-dashoffset"}`). The CSS property snaps to whole numbers under `pathLength="1"`, so the line jumps.
  - **Kinetic type:** `klabel` + `kin` / `kout`. Words rise in their masks on (or just before) their spoken words, and leave upward before the cut. Labels sit in their own plane, which can drift a few px (parallax, settling within `SETTLE`).
  - **Typing:** `typed` + `type(sel, at, secondsPerChar)` / `untype`. For a value switch: untype, then retype the new value 0.2s later.
  - **Data pulses:** `pulse` + `run(sel, at, dur, reps, gap)`, an even pace and finite repeats.
  - **Staggered reveals:** `wipeIn(q(...), at, dur, stagger)` across a window's placeholder rows, plates or checklist rows (a stagger of 0.03–0.1s).
  - **Exits:** clear a beat with the reverse helpers (`kout`, `unlead`, `untrim`, `unpop`, `unwipe`, `wipeOut`, `away`), staggered over 0.13–0.25s before the cut, never a blanket fade.
  - **Show it on its word.** An object never waits on screen for its line: a window, terminal or plate appears on the word that names it. If a handoff would land on something before its word, land it on the first object that *is* spoken at the cut instead (v4: the CTA's window lands on "Self-hosted", and the Terminal waits for "Docker").
- **Screenshot motion (the scenes are in `kit/examples/paseo/`, the helpers in the kit lib):**
  - **Zoom inside a window** (`zoomIn(sel, at, s, ox, oy, dur, from)`): the screen scales about a point measured in the shot's own px while the frame holds still (`E.cam`, scale ≤ 1.6). Zoom out with the same origin (`from = s`, `s = 1`), and never let the in and out tweens overlap. Trim boxes that ring zoomed UI go in the window's fixed `over` layer at the zoomed coordinates, so their strokes stay 4px.
  - **Screen push** (`pushScreens(a, b, vw, at, dur)`): the image swap as one move: a leaves left while b enters from the right, both motion-blurred. A zoom on b starts when the push lands.
  - **Converge** (`converge(items, pt, at, dur, stagger, k)`): items fly their centres to one point, shrinking to `k` about their centres and accelerating in (`E.in`), staggered 0.05s, hidden on arrival. The items carry `MB()` and static contents.
  - **Detail lens** (`lensIn(box, mf, inset, src, dst, at)` / `lensOut(box, inset, at)`): trim box, then a morph frame from the region to the inset, then the inset swaps in and its image settles from scale 1.12. Draw the inset's magnified image as a CSS background of the same shot (`background: url() -x·k -y·k / W·k H·k`), not a second `<img>` with the same src.
  - **Stretch tether** (`stretch(sels, dA, dB, at, dur)`): a tube and its pulses tween their path `d` from A to B as the thing they are tied to moves. A and B need the same command structure so each number interpolates.
  - **Dimension line:** `draw()` the two half-lines out from the centre, then `pop()` the ticks as the line reaches them.
- **v5 implode cut (the scenes are in `kit/examples/uncensored/`):**
  - **Out side** (`implode(p, at, pt, lift, cam)` + `over: seed(p)`): the scene's `.lift` (`#p-lift`) scales to 0.015 about the screen point `pt` (converted to lift coordinates through the scene's settled camera) in 0.36s `E.in`, then hides; the seed (a `spark`, lime with a dark edge) pops in at `pt` as the frame vanishes. Start it about 0.42s before the cut, after everything that must be seen has been seen; nothing needs clearing first, because the implode is the clear. The scene returns `fade: false`.
  - **In side** (`seedIn(p, pt)` + `over: seed(p)`): the seed is at `pt` on frame 0 and pings once. The scene's first lines grow out of it, drawn by sparks (`spark` + `sdraw(head, sel, d, at, dur)`: the trim and a spark head along the same path, same ease, so the dot rides the line's front, then pings where it lands). Put `pt` on the first object's outline (e.g. the front-bottom corner of a silhouette) and keep it in the plan, so both sides read one number.
  - Use it once or twice a reel, for a real turn (but, the catch, however). It replaces the match cut for that cut; don't carry objects across it.
- **Explainer transitions (timeline helpers in every scene's `anim`, API.md):** a second set on top of the v4/v5 layer. Every one blurs while it moves and is sharp at rest (the blur is motion, never a look), eases with the `E` set, and is seek-safe.
  - **Component transitions** (inside a scene, on the word):
    - `enter(sel, at, { y 60, s 0.95, d 0.3, blur 12, stagger })`: the default arrival for a drawn window, a card, a readout or a tag row: fade + scale 0.95 → 1 + rise + blur 12 → 0, `E.out`. Lists stagger 0.06.
    - `exit(sel, at, { s 0.95, d 0.2, blur 12 })`: fade + scale down + blur, `E.in`, 0.13–0.2s; overlap it with the next entrance instead of leaving an empty beat.
    - `rows(sel, at)`: list rows and small parts, a 16px rise with a light blur, 0.06 stagger.
    - `blurIn(sel, at)`: a text or label blurs in where it stands (no move), 0.067 stagger.
    - `bpop(sel, at, { from 0.6 })`: chips, tags, badges, checks pop with a blur. No spring: it settles with `E.out`.
    - `swap(oldSel, newSel, at)`: one value replaces another on the same spot with a blur (a status, a button label, a readout), instead of a hard `tl.set` swap.
    - `count(sel, from, to, a, b, { dec, prefix, suffix })`: a number rolls up with separators (1,800+, 32 / 32, 100%). Right-align the digits so the units beside them never move.
    - Persistence stays the first choice : an object that exists in the story stays and transforms (match cuts, carries, in-scene morphs) rather than leaving and coming back.
  - **Frame transitions** (between scenes; pick by what the cut means):
    | Cut | When | How |
    |---|---|---|
    | **Match cut / persist** (default, most cuts) | the next scene continues the same thing | the v4 handoff (`_plan.cjs`, morph frames, carries), as above |
    | **Whip-off + push-in** | change of subject inside one world, the quickest cut | `whipOff` on what leaves (0.16 s, sideways, heavy blur) and `pushIn` on what stays (up to 1.3×), in the same scene or across a cut with `fade: false` |
    | **Scale dive** | going down through levels to a detail (once per reel) | `scaleDive` (0.2), one continuous zoom, no blur, no cut; reversed it is a pull-out |
    | **World flip: whip + flash** | the picture changes world: the dark field ↔ a light full-bleed page, "what it does" ↔ "how it works inside" | out: `whipOut(p, D - 0.2)` (the scene's `.lift` whips up: y −300, scaleY 1.6, blur 18, 0.18 s `E.in`) and return `fade: false`; in: put `L.flashLayer(p)` in `over`, then `flash(p, 0)` (one frame of mid-grey `#8a8a8a`) and `whipIn(p, 0.02)` (lands from y 70, scaleY 1.3, blur 12, 0.35 s `E.out`). A carried object can whip by itself with `o.sel`. |
    | **Zoom into an object** | going inside a thing (the downloader → its connections, a chip → its cores) | out: `zoomInto(p, D - 0.42, [cx, cy])` (`.lift` scales ×3.2 about the object's centre in `.lift` px, blurs and fades, 0.4 s `E.in`); in: `zoomFrom(p, 0)` (grows from 0.86 with a blur, 0.35 s `E.out`) |
    | **Focus pull** | two unrelated pictures in the same world (a drawn scene into a screenshot, a 2D beat into 3D) | out: `focusOut(p, D - 0.36)` (scale 1.06, blur 14, fade, 0.35 s `E.in`); in: `focusIn(p, 0)` (from 0.94 and blur 14, 0.3 s `E.out`) |
    | **Implode to a seed** | a turn in the argument | v5, above |
    | **Hard cut** | rare: only on a beat word, together with a world flip; never in the lit world | |
  - Keep world flips to every 15–30 s at most, and never two kinds of frame transition on one cut. A cut that doesn't match-cut returns `fade: false` on its out side and **drops that cut's morph frame from `over`** (an `mframe` left in `over` without `mfSet` draws as a white square at the top-left).
- **Lit motion (lit tier only, 5.10; code builders in `kit/scripts/lib/lit.cjs`):**
  - **Sheen** (`M.sheen(id, at)`): one soft band of light crosses one glossy face (glass, polished or plated metal, enamel) left to right in 8 f, once, 2–6 f after the object settles or on the word that names it. One object at a time, about one per 5–8 s; it is a rationed accent and each use is a `sheen` row in the direction's hit list. Never on matte materials, never across the page.
  - **Turn** (`M.turn(id, at)`): a coin or disc stands on its edge and turns to face over 12 f, its thickness visible on the way. One turn per hero object, on the word that needs it. The light stays upper-left while it turns.
  - **Ground switch** (`M.groundSwitch(toId, at)`): the world changes under a subject that holds its place and look: the new ground comes up in 4 f on the first word of the sentence that changes mode, while the old world's props blur out (`blurOut` / `M.dim`) over the same frames. A ground never changes with nothing carried across it.
  - **Rack focus** (`M.dim` / `M.undim`): the group that is not the subject goes to 45% and 6 px blur over 8 f as the new subject arrives in front.
  - **Grow** (`M.growCyl`, `M.growBar`): bars grow `E.out` over 0.4 s with their numbers counting on twos; all growth is a transform, never a layout tween.
  - Lit objects that fall still land with `land` / `dropDust` by their class, with **no bounce** (the drop-dust rule stands); their contact layer (`#id-s`) widens and fades while they are in the air.
- **First frame (hook scene, 6.0):** the hook's main object and its number are on screen by 0.5s. Entrance moves on them start at 0 and finish by 0.5s (a 0.25–0.3s `E.out` slide or assemble), or the object is simply there at frame 0 with only its secondary parts animating in. "Show it on its word" (below) doesn't hold the hook object back: the hook is the first word. `verify.mjs` checks this.
- **Sync:** every visual event lands on its word in `transcript.json`. Objects appear just before or on the word that names them, and tags pop on the word that confirms them.
- **Banned:** `back.out` (except the caption keyword box's pop, section 8), elastic, bounce, overshoot on interface, type and camera (mass objects rebound by physics through `land`, above), rotation entrances, shakes (a mass impact's single `kick` is not a shake), long slow moves (anything over about 0.6s that isn't a scale dive, a hold or a slow scroll), glitches, spins, morph-blob transitions and infinite loops. Whips are allowed as `whipOff` + `pushIn` and as the world flip.
- **Seek-safe GSAP only:** use one paused timeline per scene and `fromTo` tweens. Hide initial states with `gsap.set` outside the timeline. A later tween on the same property needs `immediateRender: false`; without it, the later `fromTo` writes its start value at build time and hides the element before its turn. No `Math.random` and no clocks.

---

## 8. Captions

**Captions follow the frame.** Position, size, grouping and the word-by-word motion below are the default. Two things follow the direction brief:
- **Ground.** Over a light ground the words are dark (`captions.inkLight` `#15171d`, earlier words `mutedLight` `#6b6f7a`), over a dark ground light (`ink`, `muted`). Scenes declare their light spans with `capLight`; `build-scenes.cjs` writes them to `assets/js/caption-theme.js` and the captions change ink on the frame the ground changes. Nothing is re-timed.
- **Keyword box colour.** A keyword may carry its concept's identity colour: `{ "word": "cache", "col": "#8b7cf6" }` in `reel.json` → `captions.keywords`. Without `col` the box is `captions.box` (lime) on a dark ground and `captions.boxLight` (a dark olive-lime, `#5f7d00`) on a light one. Pick a `col` that reads on the ground it appears over (3:1 against it).
- A reel's brief may also set `captions.ink`, `muted`, `box`, `boxFill`, `top` and `size` in `reel.json`; the defaults live in `scripts/config.json`.


Karaoke captions with a selection box in the brand lime. `scripts/captions.mjs` builds them; settings are in `config.json` → `captions`, and per-reel overrides go in `reel.json` → `captions`.
- **No plate:** bold Inter words float on the page, centred, 72px, line height 1.14, `-0.015em` tracking. A group longer than 14 characters wraps to two balanced lines (the first line slightly shorter).
- **Word by word:** each word appears on its spoken word with a blur-in (blur 12 → 0, opacity 0 → 1, y +8 → 0, 0.16s `expo.out`).
- **Newest word bold:** the newest word is bold white (`#ffffff`, 700). When the next word arrives, earlier words drop to muted grey (`#6e6e6e`, weight 450), so the eye always lands on the newest word.
- **Keyword selection box:** about one keyword per sentence (the product name, the hook's key noun, the claim's key word, the CTA keyword) gets a Figma-style selection box. It has a 3px lime (`#d3f654`) outline, a soft lime tint behind the word (`rgba(211, 246, 84, 0.2)`) and two round lime handles with dark edges at the top-left and bottom-right corners. The box pops in just after the keyword starts (scale 0.88 → 1, then the handles, `back.out`). This is the one sanctioned overshoot. The keyword stays bold white. List the keywords in `reel.json` → `captions.keywords: [{ "word": "taskbar." }, { "word": "vendor app." }, …]`, spelled as `script/cues.md` shows them, with `nth` for a repeated word. `captions.mjs` fails on a keyword that isn't spoken, and warns when there are none.
- **Position:** the group's top is at y 1392, inside the caption band below the art (two lines reach about y 1560).
- **Grouping:** at most 4 words and 24 characters per group. Break at `, . ? ! ; :` or at a pause longer than 0.3s, then split each phrase into the fewest groups that fit, balanced by width. A keyword span is never split. A group stays up until the next group starts, and blurs out in its last 0.08s.
- **No emoji.**

---

## 9. Do / Don't checklist (run on every contact sheet)

**Do**
- Keep the core rules (0.1): one subject per beat, something changes every 0.5–0.8s, nothing still past about 1.2s (a hold on a key number up to 2s).
- Use the move list's moves and timings (0.2).
- In the line world, use a near-black page, a faint grid and off-white 2.5px outlines; in the lit world, a near-black floor with a soft lift and rendered objects (0.3).
- Keep lime as the brand accent with dark edges, popped on key words; give parallel visual components (lanes, threads, segments, series) the data palette (2) when they must be told apart.
- Use Inter only: small caps labels and plates, no big headings.
- Use leader lines with orthogonal elbows and unboxed caps labels.
- Make each beat's subject big and alone, and keep a top-to-bottom flow.
- Keep all content inside x 58–1022 and y 170–1305, with captions at y 1392–1560 (the frame chrome alone sits in y 1320–1360).
- Have the hook's main object and its number on screen by 0.5s (6.0), and show the twist as a drawn result or mechanism, not a screenshot.
- Keep the meet scene to a 1.5–2.5s name reveal that hands into how it works, with no README or web page before about 12s.
- Make every object appear on its own word, and keep line-world moves quick then still (no scene-long camera crawl; the outlines must not shimmer in the Studio player; a full-bleed screenshot's slow scroll and the lit world's drift are the exceptions).
- Draw every custom app window as a close, simplified replica of the product's real UI, in light mode, with real contents, and let the cursor do every click and drag in it (5.9, `light.cjs`).
- Hold new objects, patterns and motion to the same bar: verify.mjs clean (0 errors, 0 warnings) and, within the reel, every scene reads as the same reel.

**Don't**
- Use gradients, shadows, glows, blur as a look (motion blur and the explainer transitions' blur only on moving parts, sharp at rest), or photo textures in the line world. **The lit tier (5.10) and the lit world (0.3) lift this for hero objects and grounds**: lit objects, and in the lit world rendered 3D images, are the look there; nothing lit that the brief's material cast doesn't list.
- Use rounded SaaS cards or pills in the reel's own frame (they belong only inside drawn app UI, 5.9), emoji, stickers or rotated stamps.
- Draw placeholder UI: grey bars or empty boxes standing in for an app's contents.
- Open the reel on an empty grid that draws itself in, or put a README, web page or dense screenshot in the hook, twist or meet scenes.
- Use a header, hero word, a drawn title bar on a screenshot (any bar, dots or URL strip the reel adds; 5.7), or text on lime.
- Use random colours outside lime and the data palette, red/green tags in the reel's own frame, coloured text on the page, or pure white lines.
- Draw a custom UI in dark mode (unless the product has no light theme at all), or show a UI change that no cursor click or drag causes.
- Overlap objects, crowd a frame or leave objects floating unconnected.
- Use bouncy easing, shakes, spins, slow moves (over about 0.6s, except a scale dive or a slow scroll) or anything that loops forever. (A mass object's physical rebound via `land`, and its single `kick`, are not bouncy easing.)
