# WORKFLOW.md: /repo-reel end to end

Run the steps in order and tick each one. Steps marked **[script]** are done by a deterministic file in `scripts/` (section 10). Run the script; don't redo its work by hand. Every script prints what it did and exits non-zero with a clear message when something is wrong.
The output follows DESIGN.md (core rules, move list and world style first, section 0) in look and pace, and this file in sound.

In the commands below, `S=~/.claude/skills/repo-reel/scripts` and `P=<videosDir>/<slug>` (the path `scaffold.mjs` prints).

## Checklist (one page: run this, open a section only when a step needs its detail)

Each phase works only from files on disk, so each can start in a fresh session (the user usually stops between them).
Read the rest of this file by section (`Read` with offset; the headings are listed by `grep -n "^## " WORKFLOW.md`), never whole.

**Phase A · setup + assets** (then stop if the user said so)
1. `node $S/setup.mjs --quick [--voice]`: fixes a stale API.md itself; stop on any other failure (§0).
2. `node $S/scaffold.mjs <url> --slug <NN><name> && node $S/intake.mjs $P` (§1).
3. `node $S/lines.mjs $P <Script.txt> --ids hook,twist,meet,…,cta`: lines.json + reel.json cta.keyword, no retyping (§2).
4. `node $S/audio.mjs $P --voice <file>` (or no flag for Kokoro): prints voice vs script; the voice wins (§3).
5. Pick caption keywords from `script/cues.md`, write them into reel.json once, `audio.mjs $P --from captions` (§3).
6. `node $S/capture.mjs $P --site <url>`: repo shots + the whole site with gridded peeks (§4.1, 4.2).
7. `node $S/logos.mjs $P <name=slug:variant …> --ui <icons>` (§4.3). MCPs only for what these can't do.
8. One `research/crops.json`, `node $S/crop.mjs $P research/crops.json --clean --sheet`, Read the sheet once (§4.2).
9. Delete `research/_peek*`, give the inventory table (§4.4).

**Phase B · direction** (/reel-direction writes `direction.md`; its `hits.mjs --fix --write` makes `script/hits.json`)

**Phase C · build** (fresh session: read `direction.md`, `script/cues.md`, `kit/PATTERNS.md`; look up helpers with `node $S/api.mjs --show a,b,c`)
10. The storyboard, always: the scenes are made from its drawing code (§5). The project already has one → use it as it is, only add the exports (§5 step 2). None → draw it, show it, wait for the go-ahead.
11. Write the scenes from the storyboard's own pieces through `scripts/lib/board.cjs`, animating from one storyboard frame to the next (§6.0), `node scripts/build-scenes.cjs` every scene or two (§6, PATTERNS.md §2).
12. `node $S/verify.mjs $P --dense --cuts --small` once, then `node $S/compare.mjs $P`: every storyboard frame beside the reel's frame at that second; every pair must match (§6.0). Then the fix loop (§7.0), in a **fresh session**: every finding of a round in one `.patch`, `node $S/patch.mjs $P --verify` (re-checks only the changed scenes, one `snaps/round.jpg` to read).
13. Log every deviation in `direction-deviations.md`, start the preview, give the URL; never render (§8).
14. Thumbnail, once the preview is approved or when the user asks: `thumbnail/template.txt`, then `node $S/thumbnail.mjs $P` (§8.1).

---

## 0. Setup and fixed resources (run `setup.mjs` first, never auto-download)

**Before every reel, run `node $S/setup.mjs --quick`** (add `--voice` when the user hands over their own recording: it skips Python and the Kokoro model, which only `tts.py` uses). Run it without `--quick` (adds the sha256 pass) on first use and after the models or the music change. It checks node, ffmpeg/ffprobe, `gh auth`, the pinned HyperFrames CLI, Python with its packages, both models (size + sha256 against `scripts/models.json`), the Parakeet runtime and the music bed. It prints a numbered fix list and exits 1 if anything is missing. **If it fails, show the user its fix list (the links included) and stop.** Downloads follow SKILL.md rule 4.

Settings: `scripts/config.json` holds the public defaults. `scripts/config.local.json` (gitignored, optional, see `config.local.example.json`) holds this machine's overrides: `python`, `videosDir`, `modelsDir`, `music.file`. Both are deep-merged by every script. Set the bed's tempo there too (`music.bpm`, `music.beatPhase` = the time in seconds of any beat in the file) so `timing.mjs` can write a beat grid; garten is 143.55 BPM, phase 0.184.

| What | Where / value |
|---|---|
| New reel project | `<videosDir>/<slug>/` (default `~/repo-reels/`; lowercase repo name, e.g. `multipath`) |
| Quality reference | DESIGN.md section 0, `kit/examples/v3/` (line-world basics), `kit/examples/v4/` (the v4 motion layer, match cuts, `_plan.cjs`), `kit/examples/crafted/` (crafted objects, DESIGN.md 5.8) and `kit/examples/replica/` (drawn app UI in the interface guideline, the repo-card hook, the full-bleed README scroll, the stage scale; DESIGN.md 5.9). |
| Interface guideline | `kit/InterfaceDesignGuideline.md` (copied into each project): how every drawn app window looks (DESIGN.md 5.9), built with `kit/scripts/lib/ui.cjs`. A user who hands over their own guideline file replaces it in the project. |
| Project template | `kit/` (fonts, `iso.js`, `motion-blur.js`, `scripts/lib/reel-lib.cjs`, `scripts/build-scenes.cjs`, `scripts/scenes/_cta.cjs`; `kit/examples/` is reference only and is not copied) |
| **TTS model (Kokoro v1.0)** | `models/kokoro/` → `kokoro-v1.0.onnx`, `voices-v1.0.bin`. The user downloads these; links are in `models/kokoro/README.md` and `models.json`. |
| TTS settings | voice `af_heart`, `speed=1.14`, `lang="en-us"`, 24 kHz out, **0.3 s** gap between lines, silence trim threshold 0.01 (keep 0.03 s before, 0.08 s after) |
| Voice loudness | `loudnorm=I=-16:TP=-1.5:LRA=11`, 48 kHz mono → about −16 LUFS |
| **ASR model (Parakeet TDT 0.6B v3 int8)** | `models/parakeet/` → `encoder/decoder/joiner.int8.onnx`, `tokens.txt` (the HyperFrames-pinned revision; links in `models/parakeet/README.md`). HyperFrames reads them from `~/.cache/hyperframes/parakeet/parakeet-tdt-0.6b-v3-int8/`, and `setup.mjs`/`transcribe.mjs` fill that cache from `models/parakeet/` (hard links, `tokens.txt` normalised to LF). Whisper is not used. |
| **Background music** | bring your own: the first audio file in `music/`, or `music.file` in `config.local.json`. Ideally 40–60 s and licensed for social media. `scaffold` copies it into each project root. No track ships with the skill. |
| **Music volume** | computed per track from its loudness: `volume = 0.134896 · 10^((−7.0 − LUFS)/20)`, the v3 reference (garten at −7.0 LUFS → 0.134896, about 8 dB under the voice). `data-fade-in="0.3"`, no ducking, the same on every clip. |
| Python | `python` from config (3.10+), with `kokoro-onnx==0.6.1 soundfile numpy` |
| HyperFrames | pinned `hyperframes@0.8.156` (`npx --yes hyperframes@0.8.156 …`). Don't bump the pin mid-reel; it would change how every reel renders. |
| Render settings | 1080×1920, 30 fps, mp4, quality `standard` (h264, AAC 48 k) |

---

## 1. Scaffold + intake **[script: `scaffold.mjs`, `intake.mjs`]**

```bash
node $S/scaffold.mjs <github-url> [--slug name]   # → videos/<slug>/ (refuses to overwrite)
node $S/intake.mjs $P                             # → research/repo.json, README.md, images.json, facts.md skeleton
```
- `scaffold` copies the kit and the music, and writes `meta.json`, `package.json` (pinned) and `script/reel.json` (`owner, repo, slug, title, repoUrl, url, cta`).
- Project layout (`scaffold` creates every folder):
  ```
  <slug>/
    research/      repo.json, README.md, images.json, facts.md (step 1)
    script/        reel.json, lines.json (steps 1–2)
    assets/        audio/ (step 3), shots/ + shots/site/ (step 4), logos/ (step 4), fonts, js
    storyboard/    storyboard-lib.cjs (kit) + make-storyboard.cjs → storyboard.htm → storyboard.png (step 5); the scenes import its pieces
    thumbnail/     template.txt (kit) → thumbnail.html + preview.png (step 8.1)
    scripts/       lib/reel-lib.cjs, build-scenes.cjs, scenes/*.cjs (step 6)
    compositions/  scenes/*.html, captions.html, bg.html (generated: never edit)
    snaps/         review/ and dense/ snapshots and contact sheets (step 7)
    renders/       <slug>.mp4 (step 9)
  ```
- `intake` uses `gh api` (no browser). `images.json` = `{screenshots, stackLogos}`, with badges removed and relative paths resolved to raw URLs.

Then the judgement part:
1. See what the tool *looks like* from `capture.mjs` (step 4): `research/_peek-images.jpg` (every README image on one sheet) and the site peeks; note which images show the **real product UI**. These become the "meet" screenshot. No browser MCP for this.
2. Read the README (and the site) for what the scenes draw: real names, numbers, buttons and states. Don't write `research/facts.md`: the script comes from /repo-script, which already checked every claim against the repo, and no scene reads the file (`intake` still leaves an empty skeleton).

## 2. The given script → `script/lines.json`

The user always hands over the finished script (from /repo-script; usually `Script.txt`). /repo-reel never writes or rewrites the narration, and there is no script approval gate: script changes go back to /repo-script.
**Run `node $S/lines.mjs $P <Script.txt> --ids hook,twist,meet,…,cta`.** It drops `[Hook]` labels, straightens quotes, splits one line per sentence (`--split para` for one per paragraph), names them with your `--ids` (it lists the lines and fails if the count is off), writes `script/lines.json` and sets `reel.json` → `cta.keyword` from the `Comment "KEYWORD"` line. The rules below are what it does, and what to fix by hand if a sentence should be split differently.
1. Read the script file. If the user gave a voice file too, its words win over the file (`Script.txt` is reused between reels and can still hold the previous one): `transcribe.mjs` fails when the word count is more than 15% off. When it fails, or the transcript clearly differs, build from the voice's words, spelled the way the repo spells them, and tell the user.
2. Write `script/lines.json` (`[{id, text}]`, the script's text exactly, one entry per sentence or clause that gets its own scene; drop `[Hook]`-style labels; ids are short lowercase words like `hook`, `twist`, `meet`, `cta`). Use straight quotes (`"`), not curly ones, around the CTA keyword.
3. The CTA line is `Comment "{KEYWORD}" and I'll DM you the GitHub repo link!`: `reel.json` → `cta` stays `{ "trust": [], "device": false }` (the scaffold default) and the CTA frame shows "Comment KEYWORD" and a Comment → Commented click, with the keyword read from that line (DESIGN.md 6.1). Only if the CTA line names trust points, set `cta.trust` to them. Each `word` must appear in the CTA line; the last item sits under the device:
     `[{"text":"No server","kind":"x","word":"server"},{"text":"No account","kind":"x","word":"account"},{"text":"Runs on your PC","word":"PC"}]`
     Optional CTA keys: `device` (default laptop; `false` = no device, the plates stack centred), the last trust item may add `code: ["line", ...]` (a real command from the README, typed into a Terminal window under its plate), `glyph` (laptop screen art: `"merge"` default, or `"fan"` for one-to-many; names live in `L.GLYPHS`), `shotH` (repo-header height, default 1300), `mode` (`"comment"` default, or `"follow"` for the v3 "Follow for more useful tools" layout with the URL plate), `keyword` (default: the quoted word after "Comment" in the CTA line) and `follow` (the word that starts beat B; default `"comment"` / `"follow"`).

## 3. Audio, timing, captions, index **[script: `audio.mjs`]**

```bash
node $S/audio.mjs $P                  # tts → transcribe → align → timing → captions → assemble
node $S/audio.mjs $P --voice <file>   # your own recording instead of Kokoro: voice → timing → captions → assemble
node $S/audio.mjs $P --voice <file> --tighten   # + cut the recording's pauses to 0.18 s ("reduce pauses"); loudness levelled once
node $S/audio.mjs $P --from align     # re-run from a later step (tts | transcribe | align | timing | captions | assemble | plan)
```
**Two ways in, same output.** When the user gives only the script, Kokoro voices it (`tts.py`, the default). When they hand over their own recording (wav, mp3, m4a…), run `--voice <file>`: `voice.mjs` copies it to `assets/audio/narration-user.<ext>`, loudnorms it with the same chain as `tts.py` (with `--tighten`, in the same ffmpeg pass it first cuts every pause over `voice.tighten.min` 0.2 s down to `voice.tighten.keep` 0.18 s, so the loudness is levelled once; never pre-process the file with a separate pause or level script), and, because a recording has no TTS stitch points, finds each line's span from its words (pass 1: every line spans the whole file and align only places the words; pass 2: each line = its first word − 0.05 … its last word + 0.08, inside its neighbours; align again). `narration.json` gets `"source": "user"`, so a later plain run (or `--from tts`) refuses to overwrite the recording with Kokoro and says how to go on (`--voice` again, `--from align`/`timing`/…, or `--tts` to switch to Kokoro on purpose). The same 87.5 s limit applies; trim the recording rather than speeding it up. Everything after (timing, captions, assemble) is identical for both.
What each step does (each one can also be run alone as `node $S/<step>.mjs $P` or `python $S/tts.py $P`):

| Step | Does |
|---|---|
| `tts.py` | Kokoro per line, trim, 0.3 s gaps → `narration-raw.wav`; loudnorm → `assets/audio/narration.wav`; writes `narration.json` (sample-exact line starts). **Fails if the voice is over 87.5 s** (the reel is at most 90 s): ask the user for a shorter script (from /repo-script); never speed up the voice. Warns under 44 s. |
| `transcribe.mjs` | Parakeet → `assets/audio/transcript.json`. It judges by the file, not the exit code (the CLI can exit 1 after a good write). If the HyperFrames cache is missing or broken it refills it from `models/parakeet/`; if those files are missing too it prints the download links and stops. **It never downloads.** Fails if the word count is >15% off the script. |
| `align.mjs` | Character-level alignment of the script's words onto ASR timings, so ASR splits and merges ("open source", "10" for "ten", "checks." swallowing "each network") resolve without hand fixes. It clamps every line to its TTS span, because Parakeet word ends run into the next word and eat the line gaps. → `assets/audio/words.json` `[{text,start,end,line,li}]` in script spelling. Prints weak matches: listen to those words. |
| `timing.mjs` | → `script/timing.json`: scene `NN-<id>` (`p` = `fNN`) starts **0.10 s before its line's first word**, snapped to 0.05 (scene 1 at 0); duration = next start − start; **total = voice length + 2.04 s** (e.g. 46.82 + 2.04 = 48.86), and fails over 90 s (`timing.maxReelSeconds`). `beats`: one `[from, bpm, phase]` per music clip for `L.beatGrid(timing.beats)`, or null with a warning when `music.bpm` isn't set. Music: one clip if the bed covers the reel; otherwise the next clip (media-start 0.27) restarts the bed in the latest speech pause before the bed runs out (v3: at or before 42.4 s), repeated as often as needed. Also writes **`script/cues.md`**: every scene's words at their scene-local times (what `s.at()` returns; a repeated word shows its index, `AI#1` = `s.at("AI", 1)`) and the music beats in local time. Write scenes from it. |
| `captions.mjs` | Karaoke captions (DESIGN.md section 8, the box in brand lime). No plate: each word blurs in on its spoken word, the newest is bold white and earlier ones go grey, and the keywords in `script/reel.json` → `"captions": { "keywords": [{ "word": "taskbar." }] }` get the lime selection box with two handles. Breaks at `,.?!;:` or a pause > 0.3 s, then the fewest balanced groups of **4 words and 24 characters**; over 14 characters a group wraps to two lines (72 px, top y 1392). Fails on a keyword that isn't spoken and warns when none are set. **Pick the keywords once `cues.md` exists** (about one per line: the product name, the hook's key noun, the claim's key word, the CTA keyword), then run `--from captions`. Other settings can be overridden the same way (same keys as `config.json` → `captions`). |
| `assemble.mjs` | `index.html` (bg track 0, scenes 1, captions 5, voice 10, music 12) and `compositions/bg.html` (plain grid), both with the right total. `build-scenes.cjs` (step 6) rewrites `bg.html` with the grid plus the frame chrome (DESIGN.md 4). |
| (`plan.mjs`) | No longer part of `audio.mjs` (the stub was always rewritten by hand). Write `scripts/scenes/_plan.cjs` yourself as one `L.plan(timing, { lift, camEnd, R, hands, holds })` call (step 6; scene keys and times are in `cues.md`). `node $S/plan.mjs $P` still writes the stub if you want it. |

(Scenes lead the voice by 0.1 s.)

## 4. Visual assets: repo, product website, logos **[script: `capture.mjs`, `logos.mjs`, `crop.mjs`]**

**Scripts first, in this order, with no MCP:** `capture.mjs $P --site <url>` (repo shots + the whole product site with gridded peeks, 4.1 and 4.2), `logos.mjs $P <specs> --ui <icons>` (4.3), then one `crops.json` and `crop.mjs $P research/crops.json --clean --sheet`. Chrome DevTools MCP is only for what a script can't do (a tab to click, a tilted 3D mock-up to flatten, an element under 420 CSS px that needs DPR 4); don't load or try it first. Collect the site crops at setup as before: the user looks at them and decides what to use.

Run this right after the narration (step 3): the script's lines and their timings tell you which beats need which picture. Capture what the script's visual ideas need. That's always **`repo-header.png`** (the CTA needs it; `check` fails without it). **Product images and screenshots can be used in any beat wherever they help**: real UI, diagrams or images from the README or docs, demo frames, starter kits or example outputs. Use as many as the reel needs, as long as each one shows something real and the frame stays readable. Files the user drops in `$P/assets/shots/` count too; use them as they are.

Where things go: `assets/shots/` (repo header, README images as `_src-<name>.png`), `assets/shots/site/` (product website shots), `assets/logos/` (SVG logos), `renders/<slug>-readme-9x16.png`. Raw captures are `_raw-*.png` and are deleted by `crop.mjs --clean`; `_src-*` files are kept.

### 4.1 Repo page and README

**Run `node $S/capture.mjs $P` first.** It does steps 1–7 below in headless Chrome in one go (dark, DPR 2, its own temp profile, no MCP calls): `repo-header.png` (2560 × 1300), the README 9:16 (`renders/<slug>-readme-9x16.png`) and every README screenshot from `images.json` as `_src-<name>` (badges, star charts and contributor walls skipped), plus `research/_peek-images.jpg`, one labelled sheet of all of them. It prints an inventory table. **The tall README and the blurred social card (steps 8–9) are no longer taken by default** (most reels never used them): add `--with tall` only for a full-bleed README scroll (`readme-tall.png`, 1080 × 3400, `--tall <css px>`; it prints the headings with their shot-px y, where a slow scroll can settle) and `--with card` only for a repo-card hook (`repo-card-blur.png`, `--blur W:H:X:Y` if the name isn't fully covered). Read the sheet only when the README has several images, and the shots you use; `--only header,tall` re-takes some. The manual steps below stay as the reference and the fallback (a page that needs clicking, a light-only UI).

**Measure regions with `node $S/peek.mjs <image> [--grid 100] [--crop x,y,w,h]`**: it draws a pink grid labelled in the image's own px and writes `research/_peek-<name>.jpg`. One read gives crop specs, `L.regionOf()` rects, zoom origins and region tiles; never crop by eye in rounds.

1. `new_page <url>` → `emulate` viewport `1280x1400x2` (DPR 2, so shots are 2560 px wide), `colorScheme: "dark"`. Dark matches the reel; use light only if the app's own UI is light-only.
2. Clean the page with `evaluate_script`: hide the GitHub `header`, set sticky elements to `position: static`, close cookie or sign-in banners, and widen small README images (`img.style.width='640px'`). Scroll the target into view (`scrollIntoView(); scrollBy(0,-20)`) and wait 600–800 ms.
3. `take_screenshot` (viewport) → `$P/assets/shots/_raw-<name>.png`.
4. Write a crop spec and run it:
   ```json
   [{ "in": "_raw-repo.png", "out": "repo-header.png", "crop": "2560:1300:0:0" },
    { "in": "_raw-ui.png",   "out": "tray-panel.png",  "crop": "W:H:X:Y" }]
   ```
   `node $S/crop.mjs $P crops.json --clean`. It bounds-checks every crop, prints the sizes and deletes the raws.
   - `repo-header.png`: repo name, about/description, stars. It's shown in the CTA at 959 px wide. If it isn't 1300 tall, set `cta.shotH`.
   - Product panel: a tight crop of the real UI with no browser chrome, at least 420 px wide on screen.
5. Optional `app-icon.png`: `curl` it from the repo's icon path (it's in `images.json`). README product images (mockups, diagrams) from `images.json` are `curl`ed the same way to `assets/shots/_src-<name>.png`.
6. Never recolour or add shadows to a screenshot, and never draw a title bar above it (no drawn window bar, thin-line bar, fake dots or URL bar). The app's own title bar may stay in the crop. In the scene it gets a 2.5 px ink outline only (DESIGN.md section 5.7).
7. **README 9:16 screenshot** (always; to post alongside the reel, not used in the scenes): one portrait shot of the README top at exactly 1080×1920.
   - `new_page https://github.com/<owner>/<repo>#readme` → `emulate` viewport `540x960x2` (DPR 2 → 1080×1920; 540 px gives GitHub's narrow layout so the README text stays big), `colorScheme: "dark"`.
   - `evaluate_script`: hide the scrollbar, then scroll so the README box (its README / license tab bar) sits at the top edge:
     ```js
     () => { const s = document.createElement('style'); s.textContent = 'html{scrollbar-width:none}::-webkit-scrollbar{display:none}'; document.head.appendChild(s);
       let box = [...document.querySelectorAll('a,span,h2')].find(e => e.textContent.trim() === 'README' && e.getBoundingClientRect().height > 0);
       for (let i = 0; i < 8 && box && box.getBoundingClientRect().width <= 500; i++) box = box.parentElement;
       window.scrollTo(0, box.getBoundingClientRect().top + window.scrollY); }
     ```
   - `take_screenshot` (viewport, not fullPage) → `$P/renders/<slug>-readme-9x16.png`. No crop step: it's already 9:16.
   - Check it: 1080×1920 (read the PNG header), the top edge is the README tab bar (no file list above it), no scrollbar, and the title, tagline and first lines are readable. If the README opens with a huge banner image, scroll down to where the name and description start instead.
8. **Tall README for a full-bleed scroll** (DESIGN.md 6 "full-bleed README scroll"): the same page and scroll as step 7, but `emulate` `540x1700x2`, set every sticky or fixed element to `position: static` before scrolling, and `take_screenshot` (viewport) → `$P/assets/shots/readme-tall.png` = 1080 × 3400. Read a scaled-down copy and check the top is the README tab bar and the bottom reaches the section the scroll should settle on (the commands table). Place it with `L.fullBleed()` (the screen in `.lift` coords) at its full width, and scroll the image `y` from 0 to −(its shown height − the frame's height).
9. **GitHub social card for the hook** (DESIGN.md 5.7): `curl -sL -o <dir>/og.png "https://opengraph.githubassets.com/1/<owner>/<repo>"` (1200 × 600, a small image; save it in its own empty folder under `research/`). Read it and confirm it is this repo's card (name, description, stars). If the user hands over a card, check it the same way: a sibling repo's card looks identical. Blur the name with padding so the edge melts into the white: `ffmpeg -i og.png -filter_complex "[0]crop=800:200:30:60,gblur=sigma=16:steps=3[b];[0][b]overlay=30:60" $P/assets/shots/repo-card-blur.png` (adjust the box if the name wraps to three lines), read the result, and delete the original.

### 4.2 Product website

**Run `node $S/capture.mjs $P --only site --site <url>`** (or add `--site <url>` to the 4.1 run). It scrolls the whole page so lazy content loads, makes sticky/fixed elements static, hides the scrollbar, takes `assets/shots/site/_raw-full.png` (1280 CSS px at DPR 2, dark) and writes `research/_peek-site-1.jpg`, `-2`, … (one 2400-source-px band each, with a 100 px grid labelled in source px). Read the bands, write every crop into one `research/crops.json` (`W:H:X:Y` straight off the grid, about 8 px of padding), run `node $S/crop.mjs $P research/crops.json --clean --sheet`, and Read `research/_peek-crops.jpg` once. Re-crop only the broken ones with a spec of just those (the sheet then shows just those). The MCP steps below are the fallback for tabbed, tilted or tiny mock-ups.

Most tools have a site (the repo's `homepage` in `repo.json`, or the README's first link) whose live UI mock-ups are sharper and richer than the README images. If the user already has it open in Chrome, `list_pages` and reuse that page instead of opening a new one.

1. **Survey before capturing.** `emulate` `1280x1400x2`, dark. Scroll section by section, taking low-quality viewport previews (`format: "jpeg", quality: 50`, no file), and list each section with the beat it could serve. Keep real product UI: app mock-ups, tabbed demos, phone screens, terminal/CLI panels, before/after outputs. Skip text-and-icon cards (draw those in the reel's own style instead), testimonials, pricing and sponsor rows unless the script uses them.
2. **Clean the page** with `evaluate_script`: hide the scrollbar (`html{scrollbar-width:none}::-webkit-scrollbar{display:none}`), set the sticky/fixed nav to `position: static`, close banners.
3. **Tabbed or interactive mock-ups:** `take_snapshot` for the uids, `click` each tab, wait about 800 ms, then `take_screenshot` with the mock's `uid` and `filePath: $P/assets/shots/site/<name>.png`. An element shot needs no crop. If it times out (a looping animation), scroll the mock into view, take a viewport `_raw-<name>.png` and crop it (step 6).
4. **Flatten 3D mock-ups.** UI must be flat and frontal (DESIGN.md 5.1/5.7), but sites often tilt side devices with `perspective`/`matrix3d`. In `evaluate_script`, set `transform` and `perspective` to `none` on the tilted element and its parents, then spread the devices apart with `translateX(±N px)` so none overlap. Read back `getComputedStyle(e).transform` to confirm; a leftover `matrix3d` with only a small translate is fine.
5. **Small elements get a higher DPR.** Anything under 420 CSS px wide (a single phone) is too small at DPR 2: re-`emulate` at `1280x1400x4`. Page edits like the flattening survive the re-emulate; check with the same read-back. Return to DPR 2 afterwards.
6. **Crop from measured coordinates, never by eye.** Get the rect with `getBoundingClientRect()` in `evaluate_script`; crop = rect × DPR, plus about 4 CSS px of padding so device frames and panel borders stay whole. `out` may be a subfolder (`"out": "site/phone-chat.png"`). Write all crops into one spec and run `crop.mjs --clean` **once, at the end**, because `--clean` deletes every `_raw-*`.
7. **Look at every result.** `crop.mjs … --sheet` puts every crop on one labelled `research/_peek-crops.jpg` (never hand-build an ffmpeg stack); `Read` it, and check: nothing cut off, frontal, sharp, no nav or scrollbar. Then delete the peek.
8. A screenshot shows the real product; it doesn't prove a claim on its own. Show it where the narration names what it shows.

### 4.3 Logos and icons (`logos.mjs` first)

**Run `node $S/logos.mjs $P vscode=visual-studio-code zed rust:mono … --ui palette,folder,search`** (spec = `[name=]slug[:variant]`). It fetches each mark from thesvg's CDN into `assets/logos/`, falls back across variants when one 404s, writes `<name>-ink.svg` for one-colour marks, fetches UI icons (outline look) into `assets/icons/`, copies the repo's own icon to `assets/logos/<repo>-icon.png` and prints every file's colours (the repo icon's dominant colour is the identity-colour candidate). Use the thesvg MCP below only to find a slug that `logos.mjs` reports missing (`search_icons`), then re-run `logos.mjs` with it: `get_icon` pastes the whole SVG into the context, the script doesn't.

**Brand icons, UI icons and their SVG variants come from the thesvg MCP (`mcp__thesvg__*`, configured in the reel repo's `.mcp.json`), never hand-drawn.** Draw an icon yourself only when the MCP has nothing that fits, and say so in the inventory (4.4).
- **Brand icons** (every product, tool, platform or company named in the narration or shown in a scene: the meet beat, logo tiles, "works with" rows, agent windows, the replica UI's title-row logo): `search_icons { query }` → `list_variants { slug }` → `get_icon { slug, variant }`. Pick `default` (the original colours) for the product's own mark and `mono` when it will be inked; check the name and categories in the search result so a namesake isn't picked.
- **UI icons** (every small glyph in a scene: the dark reel's 68px icon tiles and checklist rows, the replica UI's `ico` / `tile` / `btn` / `win` icons, toolbar, status and menu glyphs): the same tools with `kind: "ui"`. Use `look: "outline"` (the default) so they match the line style; other looks (`fill`, `duotone`, `glass`, `offset`, `glass-outline`, `depth`) only when the product's real UI uses that style. `list_variants { slug, kind: "ui" }` lists the looks.
- **Save** brand marks to `assets/logos/<slug>.svg` (+ the ink copy, step 3 below) and UI icons to `assets/icons/<slug>[-<look>].svg`. Recolour UI icons to the scene's tone (`currentColor` → ink `#ECEBE6` on the dark reel, `C.muted` / `C.ink` / `C.acc` in a light replica UI); keep their viewBox. In a scene, inline the file's `<svg>` sized to the slot (or use it as a CSS background like `win`'s `o.logo`) in place of the kit's hand-drawn `I` paths; the `I` set is the fallback only.
- `get_icon_url` gives a jsDelivr URL; don't load icons from the CDN at render time, always save the SVG into `assets/` (renders are offline and must be reproducible).

If the MCP isn't connected (no `mcp__thesvg__*` tools), tell the user so they can restart and approve it, and fall back to the steps below for brand logos.

1. Every product or tool **named in the narration** needs a logo (the meet beat usually shows them). Try thesvg first (above). If it lacks the product, take the logo from the product's own site or repo: the "works with" / "supports" row, the nav logo, or a sub-page (for example `/agents`, `/integrations`) when the home page lacks one. The product's own site also wins when its current mark differs from thesvg's (a rebrand).
2. Inline SVGs: read `outerHTML` with `evaluate_script`, or `curl` the page into `research/` and slice the `<svg>…</svg>` after its link with `node`. A logo that's an `<img src="/logo.svg">` is `curl`ed directly.
3. Save each one as `assets/logos/<name>.svg` with `currentColor` / `white` replaced by ink `#ECEBE6`. Keep the product's original as `<name>.svg` next to the ink copy `<name>-ink.svg`. Logos are vector marks drawn in the reel's ink, so this is allowed; screenshots are still never recoloured.

### 4.4 Inventory and clean-up

1. Delete the temp files (`research/_peek*.jpg`, saved HTML, snapshot dumps, crop specs).
2. Give the user a short inventory table: file → what it shows → the beat it suits. Add one line on what you skipped and why. Screenshots the user drops in (their own app windows) are welcome, but look at what's in them: name any personal data (their own code, folder or file names, emails, tokens) in the table and get an OK before a scene uses it.
3. Plan for motion while you capture: a screen that will zoom needs pixels to spare (capture at DPR 2–4 so a 1.6× zoom stays sharp), and a beat that tours several tools wants one real shot per tool, so they can push through one window (`fitShot` fills the window's width, or `"cover"` for a wide or short shot). Note the source-pixel rects of the regions a trim box or zoom will ring while you look at each image; `L.regionOf()` turns them into shot px later. Then go on to step 5, the storyboard (there's no gate here, unless the user asked you to stop after the assets).

## 5. Storyboard → `storyboard/storyboard.png` (every reel; check with the user before building)

**Every reel has a storyboard, because its drawing code is what the scenes are made of** (§6.0). When the project already has one (the user handed it over, or it was approved earlier), it is approved: don't redraw it or ask again, do only step 2 below and go to step 6.

**When the project has a direction brief** (`$P/direction.md`, written by /reel-direction), it is the plan, and the storyboard draws it rather than inventing a new one. First run `node ~/.claude/skills/reel-direction/scripts/hits.mjs $P --write`: it checks the brief's hit list against the voice and writes `script/hits.json` (every hit's id, time, frame, element, move and numbers). If it reports errors, fix them in the brief (they are the brief's, not the build's) before drawing anything. The storyboard's steps then quote the brief's hit ids.

Run this right after the assets (step 4): the timings, the word cues and the real pictures are all known now, so the whole reel can be planned on paper before any scene code exists. The storyboard is how the user and you agree on the reel; step 6 builds exactly what it shows.

1. Write `$P/storyboard/make-storyboard.cjs`. It `require`s `./storyboard-lib.cjs` (copied by `scaffold`; don't rewrite it). The lib gives you the whole page and its CSS (`write(dir, p)` builds the header, the scene cards and the legend from one data object, shapes documented at `card` and `page`), the frame pieces (`grid`, `caption`, `shotWin`, `shot`, `agentWin`, `logoTile`, `hl`, `klab`, `shift`, `svg`, `ltube`, `ntube`, `lpulse`, `cubeAt`) and the pink annotation layer (`mk`, `marr`, `zoomRect`). It re-exports `L` = `../scripts/lib/reel-lib.cjs` (the `T` tokens, `plate`, `stag`, `workspace`, `stopwatch`, `lead`, `hlBox`, `tube`…). Your generator only describes the scenes: `const SB = require("./storyboard-lib.cjs"); SB.write(__dirname, { name, meta, chain, news, scenes });`. If a reel needs a new frame piece, add it to `make-storyboard.cjs` (or to the project's lib copy), not to the kit. `write` saves `storyboard/storyboard.htm` (`.htm`, never `.html`: Studio lints every `.html` in the project as a composition, and the storyboard page fails that lint). Draw every frame at the reel's real coordinates (1080×1920, grid field, caption band, DESIGN.md) with the real screenshots and logos from step 4, then scale it down for the page (`transform: scale(0.5)`). The scenes are built from this same code (step 2).
2. **Make the generator importable, so the scenes can use its code.** Give every piece its own function or const (an object, a window, a label: whatever moves on its own in the reel is its own piece), build each frame only from those pieces, and end the file with:
   ```js
   module.exports = { ...pieces,             // everything a scene will need, by name
     FRAMES,                                 // [{ t: <reel seconds>, html }]: all that is above the ground, caption included, pink notes left out
     GROUNDS,                                // optional [{ from: 0, css: "<background>", fade: 0.3, light: true }]; leave out for the kit's grid
     DEFS, CSS };                            // optional: shared <svg><defs>…; page styles the frames inherit, scoped to .sb
   if (require.main === module) SB.write(__dirname, { … });   // writing the page only when run directly
   ```
   With `storyboard-lib.cjs`, give every key frame `at: <reel seconds>` and use `FRAMES: SB.frames(scenes)` (a scene card also takes `more: [frames]` after A and B). A storyboard that came ready-made (its own generator, no lib) gets the same export block and the `require.main` guard, and nothing in its drawing changes. Only a finished page and no generator: write a generator whose pieces are the page's own markup, cut out unchanged.
3. The page (dark, the reel's palette and Inter):
   - **Header:** the transition chain (every cut and the object that carries it, e.g. `phone → logo tile`), what's **new in this reel** (SKILL.md rule 7: name each new object, pattern or motion primitive and the scene that uses it), and a legend.
   - **One card per scene, in order, one per row:** two key frames **A** and **B**, each labelled with its local time and the word it lands on, the caption drawn in the caption band as it stands then (the newest word bold white, earlier words grey, the keyword in its lime box: `cap`, `act`, `kw`). Beside them: the narration line, numbered motion steps that each name their cue word and time from `words.json` (`On "phone" (4.56) the real phone screenshot rises in…`), the transition out, and the assets used. Use a filmstrip for a scene that pushes several screens through one window.
   - **Annotations in pink (`#FF5FA2`) only:** numbered circles that match the steps, dashed arrows for motion, dashed boxes for zoom regions. Pink never appears in the reel; the legend says so.
4. Render it with Chrome DevTools MCP: `new_page file:///…/storyboard/storyboard.htm`, `emulate` the viewport to 2640×1400 at DPR 1, `take_screenshot` with `fullPage: true` and `filePath: $P/storyboard/storyboard.png`.
5. Read the PNG and check it the way step 7 checks the reel: nothing spills out of a frame or a card, no overlaps between objects, plates, labels or markers, screenshots at most 1.6× inside their window, lime under 10%, every step has a cue word. Fix the generator and render again; never patch the HTML.
6. Show the user the path, one line per scene (the key frames, the motion beats on their words), the transition chain, the new primitives, and anything they should OK (a screenshot with personal data, an upscaled image). **Wait for their go-ahead.** Apply their edits in the generator, re-render, and show it again. Then go on to step 6.

## 6. Build the scenes (creative step: the direction brief sets the look, DESIGN.md is the default where it is silent; drop dust and the CTA are fixed; the layout and motion are yours to design)

### 6.0 Scenes come from the storyboard's drawing code (every reel)

At each storyboard time the reel shows that storyboard frame, exactly. So a scene never redraws, retypes or approximates a piece: it imports the storyboard's own functions with `scripts/lib/board.cjs` and adds only the motion between the frames.
```js
module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;      // SB = the storyboard's exports
  const html = Y("sign", SB.recSign(330)) + Y("lit", SB.recSign(330, 1), { hidden: true });   // one layer per thing that moves on its own
  B.ft("sign", { y: -700 }, { y: 0 }, 19.25, 0.3)               // H43   times are REEL seconds, as in the storyboard
    .on("lit", 19.9).off("sign", 19.9);                         // H45
  return B.done(html);
};
```
- **Method:** for each scene, list its storyboard frames. Split each into the pieces that move separately, one `Y` layer per piece, at the storyboard's coordinates (rest = `x: 0, y: 0, scale: 1`). Tween every layer so that it is at rest in the frame's state at the frame's time; two states of one piece are two layers swapped with `on` / `off`. A match cut starts from the previous scene's last frame, drawn with the same calls.
- `B.one(html, "div", "name")` / `B.tag(html, "rect", "name")` give an id to the first / every such element inside a piece, so a part of it can move. `B.raw("…")` takes any timeline line or kit helper (`B.t(19.9)` turns reel seconds into the scene's). The builder names are in the file's header.
- **Something is missing or wrong in a frame?** Change it in `make-storyboard.cjs`, never in the scene: both stay the same. When the user changes a frame in the preview, change the piece there too and re-run the generator.
- **Ground and shared defs** come from `GROUNDS` and `DEFS`: `build-scenes.cjs` writes them into `bg.html`.
- **Captions** stay the kit's, set to the storyboard's: keyword colours in `reel.json` → `captions.keywords[].col`, and, when the storyboard groups the words its own way, `captions.starts` (each group's start in reel seconds); then `node $S/captions.mjs $P`.
- **CTA:** the storyboard draws the kit's default CTA. A ready-made storyboard that draws the CTA itself is followed as drawn; still add nothing to it.
- **Hidden layers:** use `display`, never `visibility="visible"`, on anything inside a layer (it shows through a hidden parent; the build refuses it). The same `<img>` in two layers of a scene warns as a duplicate: show the second one as a CSS background. Text that is meant to be dim (an unlit sign) trips the contrast check: put `data-layout-ignore` on that text in the storyboard's piece.
- **Proof:** `node $S/compare.mjs $P` draws every storyboard frame beside the reel at the same second (`snaps/compare/pairs-N.jpg`, storyboard left) and lists the pairs that differ. Look at every sheet: verify passes on a frame that shows the wrong thing. Fix until each pair matches, except changes the user asked for; `--at 2.3,19.5` re-checks single frames.

The rest of this section still holds for what the storyboard leaves open: the motion between frames, eases, guard helpers, checks. Where a pattern below draws an object, that drawing belongs in the storyboard.

### 6.1 The scene file

Write one file per scene: `$P/scripts/scenes/NN-<id>.cjs` (ids from `timing.json`). The plain form, which `B.done()` returns for you:
```js
// scripts/scenes/02-meet.cjs
module.exports = (L, s, reel) => {
  const { T, make, plate, appWin, ph } = L;   // everything from scripts/lib/reel-lib.cjs
  const t1 = s.at("Wi-Fi"), t2 = s.at("Ethernet");   // local seconds of spoken words (nth match: s.at("Wi-Fi", 2))
  return { lift: 0, svg: `...`, html: `...`, anim: `...` };   // optional: over, cam, fade (below)
};
```
- **Build from the direction's hit list** (when `direction.md` exists). Every hit is built as written: its time from `s.at()` on the cue word, its ease, frames and numbers from the row, landings with `land` / `kick` at the row's class (DESIGN.md 7 "Mass objects"), interface actions with the kit's micro-interaction helpers. Put the hit's id in a comment on the tween that implements it (`// H07`). When a hit can't be built as written, or a number has to change (a ×9 zoom that only works at ×3.4), add a line to `$P/direction-deviations.md`, `H07 — what was built instead, and why`, and tell the user at the preview. Never change the direction silently. `verify.mjs` fails on a hit that is neither tagged nor logged.
- **A lit brief** (`direction.md` section 0 says `Render tier: lit`): build its hero objects with `kit/scripts/lib/lit.cjs` (`const M = require("../lib/lit.cjs")(L)`; DESIGN.md 5.10, API.md "Lit objects", worked scenes in `kit/examples/lit/`). Read four things off section 0 before the first scene: the **light rig** (the kit's is upper-left; a brief that asks for another rig is a deviation), the **ground plan** (which `M.ground` each scene gets, and each switch as `M.groundSwitch` on its word with the named subject held), the **identity colours**, and the **material cast** (one `M.slab` / `M.coin` / `M.phone` / `M.cyl` per row, its material from `M.MAT` or a reel-own `{ mats }` entry (the brief writes kit names exactly, reel-direction `lighting-materials.md` §13 "Kit names": `mat:<name>` = a reel-own `{ mats }` entry, `ghost` = an outline under a lit copy, `enamel(#hex)` = `M.enamel`, `pool` = the slab's `pool`), its parts from the row's "detail" column, its practical light from "its light"). Hit-list moves map to: `sheen` → `M.sheen` · `light` → `M.lampOn` / `M.ringOn` · `dim`, `rack focus` → `M.dim` / `M.undim` · `ground switch` → `M.groundSwitch` · `turn` → `M.turn` · a chart → `M.cyl` / `M.bar` with `count`. What the kit does not have yet is built in the project's own `reel-lib.cjs` (rule 7) or logged in `direction-deviations.md`: an object that turns in 3D other than a disc, a re-form into grains, a shatter, a tilt from plan to three-quarter with volumes growing. A brief with no tier line, or `line`, uses none of this.
- `s` = `{id, p, n, line, start, dur, words, at(word, nth)}`. **Every cue time comes from `s.at()`**: the object appears on the word that names it, and the tag pops on the word that confirms it. `s.at` throws if the word isn't in that line. `script/cues.md` lists every scene's words and times.
- **What exists: `kit/API.md`** (also copied into the project). It lists every lib object and builder and every timeline helper with its signature, one line each; under each builder, the ids it creates and how it starts (visible, drawn or hidden, and which helper reveals it); and the scene shell's CSS classes (`.code`, `.plane`, `.ctr`, `.win`, ...). Read it instead of the whole lib, and open `reel-lib.cjs` or an example only for the piece you're reusing. In the kit lib, a builder's `// ids: ... · starts: ...` comment line is what feeds that line: add one for every new builder.
- Prefix every element id with `s.p` (e.g. `${s.p}-cube`) so ids stay unique. `build-scenes.cjs` **fails on a duplicate id** within a scene or across scenes; in Harness2 a spark and a screenshot both named `p-s0` silently moved the screenshot off-frame.
- **Declare the layout so the build checks it:** a scene may return `boxes: [{ id, r, t? }]` and `overlapOk: [[idA, idB]]`. `r` is a rect `[x, y, w, h]` or a convex outline `[[x, y], ...]` in `.lift` coords, and `t: [t0, t1]` is when it's on screen (default: the whole scene). Use `L.isoHull(ox, oy, x, y, z, w, d, h)` for iso objects: their rects overlap at the corners when the objects don't. For a lib object, `L.objBox(kind, ox, oy, s)` gives its footprint (`{ hull, rect }`: laptop with its lid, router with its antennas, phone, adapter, ethBox, workspace, mediaCard), so nothing is worked out by hand; `rackAt` returns its own `box`. Boxes that overlap while both are on screen fail the build, and so do boxes that leave the grid field after the lift. List intended overlaps (an object painted in front of another) in `overlapOk`. It's optional, but it replaces a snapshot round for every layout mistake it catches.
- Reuse the lib: `make().box`, `tube`, `dtube`, `cube`, `laptop(id, x, y, glyph)`, `phone`, `router`, `adapter(id, x, y, mark)` (chip text, e.g. a 2-letter product mark), `workspace` (sealed per-session container), `appWin`, `plate` (kind `"x"`, `"plus"`, `"none"` for a name plate with no tag, default check), `stag`, `gauge`, `stopwatch`, `icoTile`/`ICONS` (speed, video, game, magnet, download, file, slides, sheet, chart, more, image, mic, pen, figure), `mediaCard(id, ox, oy, "video"|"voice"|"image")`, `layer` (version sheet), `slider`/`sliderAnim`, `hlBox` (highlight over a screenshot region), `ph` (screenshot), `lead`, `barrow`, `limeEdges`, and the crafted objects `selector(id, ox, oy, u)` (rotary selector), `board(id, ox, oy, mark, u)` (router board) and `rack(id, ox, oy, u)` / `rackAt(id, cx, base, u)` (storage cabinet: a database or server), plus `anat(ox, oy, u)` to build new ones (DESIGN.md 5.8, worked example `kit/examples/crafted/`). See `kit/examples/v3/build-scenes.cjs` for how v3 used each one.
- **v4 motion (default for new reels; DESIGN.md section 7 "v4 motion layer", worked example `kit/examples/v4/`):**
  - Fill in `scripts/scenes/_plan.cjs`, which `audio.mjs` wrote as a stub calling `L.plan(timing, { lift, camEnd, R, hands, holds })`:
    - each scene's `lift` and `camEnd`, and the rects `R` the cuts connect;
    - one `hands` entry per match cut: `h1: [from, to, rectA, rectB, t0, land]` (a rect is an `R` name or an array);
    - one `holds` entry per hold cut: `[from, to]`.

    Write the file yourself (no stub is generated): `const L = require("../lib/reel-lib.cjs"); const timing = require("../../script/timing.json"); const P = L.plan(timing, {...}); module.exports = { ...P };`.
    `L.plan` takes the cut from the next scene's start and snaps `land` to the nearest music beat (`L.beatGrid(timing.beats)`, which follows the bed across restarts; `script/cues.md` lists the beats). It throws when a hold cut's source camera doesn't end at rest or the two lifts differ, so a hold cut can't jump. It returns `{ KEYS, start, dur, beat, lift, camEnd, R, H, cam, side, report, table, ... }` (the v4 shape; `kit/examples/v4/_plan.cjs` is the same machinery written out). Every `build-scenes.cjs` run prints the plan's handoff table: each hand's t0, cut, land (and the land you asked for, when the beat snap moved it), its out and in sides and f, with a ⚠ and a t0 / land that fits when a side is outside 0.23–0.5 s or f is outside 0.35–0.6. Fix those in the plan before reading any snapshot. Keep reel-specific shared numbers (implode seeds, shared geometry) next to it in the same file. If `beats` is null, the track's tempo isn't set: ask the user for it, or land cuts on words only (`snap: false`). Rebuild the plan if the timing changes.
  - A scene returns `cam: P.cam(key)`. It also returns `fade: false` and `over: mframe(...)` when it hands off, and uses `morphCode` / `L.carry` on both sides of each cut. The extra return keys are `over` (HTML in the screen layer above the camera), `cam` (`{s, x, y, t0, t1}`) and `fade` (false = no end fade).
  - Timeline helpers available in `anim`: `E.*` eases, `seg`, `slide`, `fadeUp`, `draw`/`untrim`, `wipe`/`unwipe`, `wipeIn`/`wipeOut`, `pop`/`unpop`, `lead`/`unlead`, `kin`/`kout`, `type`/`untype`, `plateIn`, `away`, `drift`, `run`, `mfSet`/`morph`, `flow`, `dropIn`/`assemble`, `swapName`, and the explainer transitions (DESIGN.md 7): `enter`/`exit`, `rows`, `blurIn`, `bpop`, `swap`, `count` for components, `whipOut`/`whipIn` + `flash` (with `L.flashLayer(p)` in `over`), `zoomInto`/`zoomFrom`, `focusOut`/`focusIn` between scenes. A scene whose cut doesn't match-cut drops that cut's `mframe` from `over`. Lib objects: `appWinC`, `mframe`, `trimRect`, `hlTrim`, `pulse`, `klabel`, `typed`, `kword`, `swapPlate`, `MB()`.
  - **Guard helpers** (each prevents a warning or a visual bug that used to cost a verify round):
    - `dropIn(sel, at, { dy, dur, fade, stagger })` / `assemble(q(parts), at)`: the drop with a short fade (DESIGN.md 5.8). Hand-written as two `fromTo`s on one element, it trips `gsap_repeated_fromto_without_baseline`.
    - `L.kspan(sel, n, tin, tout, o)`: a kinetic label's `kin` and `kout` in one call. It throws at build time if the exit would start before the rise ends plus a hold (the cause of `gsap_tween_tail`).
    - `L.hold(tin, tout, min, what)`: the same guard for any in/out pair.
    - `L.swapPlate(id, x, y, w, from, to, kind)` + `swapName(id, at)`: a plate whose name rolls to a new value. Both names share one mask sized by the longer one, so neither is clipped.
    - `L.regionOf(rect, srcW, shownW, { zoom, origin })`: turns a region read off the source PNG into shot px (and zoomed px) for `hlTrim` boxes, instead of converting by hand.
  - **Implode cut (v5, worked example `kit/examples/uncensored/`, DESIGN.md 6 "implode to a seed" and 7 "v5 implode cut"):** `implode(p, at, pt, lift, cam)` on the out side and `seedIn(p, pt)` on the in side, both scenes returning `over: seed(p)`; the in side draws its first object out of the seed with `spark` + `sdraw(head, sel, d, at, dur)`. Keep `pt` in `_plan.cjs`. Use it for a turn in the argument, once or twice a reel.
  - **Frame chrome:** automatic. `build-scenes.cjs` writes `compositions/bg.html` with the widened grid and the scene bars from `timing.json`; nothing to do per scene. Don't edit `bg.html` by hand (it is regenerated on every build).
  - **Custom UI = a light replica with a cursor (the default; DESIGN.md 5.9, API.md "Light replica UI"):** whenever a scene draws an app window, first look at the product's real UI (its site's light-theme shots, the README screenshots; step 4 grabs them) and redraw it as a close, simplified replica in **light mode** with real contents, built with `const F = require("../lib/light.cjs")(L, { acc: "<the product's primary colour>" }), C = F.C;`. Every click or drag in it is done by the cursor (`F.cursorSvg` + `F.clicks` + `F.press`) on the word that names it, and the UI changes state as it's clicked. Lanes, threads, segments and series take `F.PAL` (DESIGN.md 2 "Data palette"). Lists of sites, sources, formats or qualities are colour-coded tags (`F.tagRow`, one colour per item, the selected one `{ tint: 30 }`), popped one by one on their words. Start an anim that animates `F.bar` fills with `F.sxInit(p)`.
  - **Dark guideline UI** (worked example `kit/examples/replica/`, DESIGN.md 5.9, API.md "Drawn app UI"; only for a UI with no light theme, or for its mechanics): every app window is the real interface with real contents from the README, built with `const U = require("../lib/ui.cjs")(L), C = U.C;` in `InterfaceDesignGuideline.md`. Never grey placeholder blocks. Size type from the guideline × 1.5. Grow a window with `U.chrome` + `U.grow` (never tween `top`/`height`), hand off between drawn windows with `U.mframeL`, and build a UI in with `U.wireSvg` + `U.rebuild`. Gotchas: double quotes inside a `style` attribute end it (write `'cv01' on`), and spaces in typed text need `white-space: pre`.
  - **Stage scale:** `L.STAGE_K` is 1 (58 px side margins on screen); lay scenes out in the field x 58 → 1022, y 170 → 1305 (the grid starts at y 170). The plan's default camEnd is `{ s: 1, y: -6 }`; a push-in (`pushIn`, DESIGN.md 0.2) goes to 1.3× at most, and never on a full-width window.
  - **Pace (DESIGN.md 0.1, 0.2):** plan each scene so something changes every 0.5–0.8 s and nothing holds still past about 1.2 s (a hold on a key number up to 2 s). Use the move list's helpers at their default timings: `enter`/`slide`/`wipeIn`/`plateIn` in, `exit`/`away`/`wipeOut` out, `pop`, `swap`, `whipOff` + `pushIn`, `scaleDive` once per reel. `verify.mjs --still` reports any still stretch. A full-bleed shot uses `L.fullBleed()`. The frame chrome has no corner marks and the grid rules span x 24 → 1056.
  - **Screenshot-heavy reels** (worked example `kit/examples/paseo/`, DESIGN.md 5.4 "Screenshot objects" and 7 "Screenshot motion"): objects `screenWin` + `fitShot`, `shotBox`, `agentWin`, `rails`, `dimLine`; code builders that return `anim` strings `zoomIn`, `pushScreens`, `converge`, `lensIn`/`lensOut`, `stretch`. `kit/examples/paseo/make-storyboard.cjs` is the matching storyboard generator.
  - Gotchas (each one cost a debug round): a later `fromTo` on the same property needs `immediateRender: false`. Two tweens that move one element in different ways at the same moment (a drop and its fade) go through `dropIn`, not two `fromTo`s. Tween trims with `attr: {"stroke-dashoffset"}`, never the CSS property. Motion-blurred elements whose contents animate are carried by static flyers. No camera or drift longer than `L.SETTLE` (the outlines shimmer). Every element appears on its own word, so land a handoff on whatever is spoken at the cut. `data-layout-allow-overlap` is not inherited, so put it on the children that are meant to overlap too. Don't run `hyperframes add motion-blur`: the runtime already ships as `assets/js/motion-blur.js`, and the registry component (a paste-in snippet under `compositions/components/`) fails Studio's lint (no `data-composition-id`, too many lines).
  - More gotchas (screenshot-heavy reels):
    - `box-sizing: border-box` is global, so a `.win` (and a `screenWin` viewport) holds (w − 5) × (h − 5) inside its edges.
    - All tweens on one element's `scale` must share a `transformOrigin` (`pop` and `converge` both use 50% 50%), or scrubbing jumps when the second tween takes over.
    - When an in and an out time come from two close words, assert out > in + a minimum hold (about 0.6s), or a label sticks or flashes. Derive the out time with `Math.max(nextWord, in + hold)` and check it with `L.hold()` (labels: `L.kspan()`).
    - An in-scene `mframe` covers whatever comes after it in the DOM, so place it before the elements it must stay under.
    - Trims and dimension lines start hidden: build them with `stroke-dashoffset="1"` and bring them on with `draw()`.
    - Measure zoom origins in the screen's own px (the shot as sized by `fitShot`), not in frame coordinates. `L.regionOf()` converts a source-PNG region to those px (and to zoomed px).
    - The same image `src` twice in one composition trips `duplicate_media_discovery_risk`; draw the second copy as a CSS `background: url(...)`.
  - More gotchas (CleanYourTV):
    - **Hold cuts share a module, so share its starting states too.** Both sides of a hold cut build the same frame from one `_<name>.cjs`. Anything that one side reveals later (a layer clipped shut, lines hidden until typed, a lamp off) must be hidden on the first side as well, or it shows early there (CleanYourTV: the clean launcher layer meant for install showed through in scan). Have the module return an `init` string of those `gsap.set` lines and start both scenes' `anim` with it; the receiving side then sets its held state (rings drawn, labels up) on top.
    - **Value swaps on plates:** `swapPlate(id, x, y, w, from, to, kind, kindTo)`. `plateIn()` rises only the first name (the second waits below the mask for `swapName`), and `kindTo` gives the new value its own tag, which `swapName` pops in as the roll lands (CLUTTERED ✕ → CLEAN ✓). Don't rise `.pw` by hand or add a second tag with a regex.
    - **Full-bleed shots and long scenes:** a full-bleed README covers the frame edges and the scene bars on purpose. The kit marks the stage (`data-layout-allow-overflow`), so the check stays clean however often a long scene is sampled; don't remove that marker.
- If a new object is needed (terminal, DB, cloud…), build it from iso boxes (or the Anatomy kit, DESIGN.md 5.8) and the `T` tokens **in this project's `scripts/lib/reel-lib.cjs`**. Never edit the skill's `kit/` or docs while making the reel: it moves into the skill only by SKILL.md rule 8.
- The **CTA layout is fixed** (DESIGN.md section 6.1) and comes from `_cta.cjs` + `reel.json` → `cta`. Don't write your own CTA unless it truly can't be expressed through that config. When the reel cuts into the CTA with a match cut (v4/v5 reels), the last scene file is one line, `module.exports = (L, s, reel) => { const P = require("./_plan.cjs"); return L.ctaCut(s, reel, { inbound: P.inbound("cta"), cam: P.cam("cta") }); };`, and the plan's landing rect is `L.ctaRects(reel.cta).n1` (`require("../../script/reel.json").cta` in `_plan.cjs`), never a hand-copied rect: `ctaCut` throws if the handoff doesn't land on the first trust plate. Same config keys as `ctaScene` (`device`, `glyph`, the last item's `code`, `shotH`, `mode`, `keyword`, `follow`). `ctaCut` needs at least one trust plate; a one-line Comment CTA with none uses `L.ctaScene` (the kit's `_cta.cjs`).
- Run `node $P/scripts/build-scenes.cjs`. It writes `compositions/scenes/*.html` and lists each scene's source, then fails (with the fix in each message) on duplicate ids and on declared `boxes` that overlap or leave the field. A missing file renders a "TODO" placeholder, so a full preview works at any time. Edit the `.cjs` files, never the generated HTML. Write each scene file once with the Write tool; after that change it with Edit or `patch.mjs` (§7.0), never a full rewrite and never shell heredocs, `sed -i` or `python -` (SKILL.md working notes).

## 7. Validate **[script: `verify.mjs`]**

```bash
node $S/verify.mjs $P                        # build-scenes (+ its checks) → check --strict → frame-0 (no snapshots)
node $S/verify.mjs $P --dense --cuts         # the one full review: a sheet per scene + a row across every cut
node $S/verify.mjs $P --dense                # + one dense sheet per scene: snaps/dense/<scene-id>.jpg
node $S/verify.mjs $P --cuts                 # + one row of frames across every cut: snaps/cuts/NN-NN.jpg
node $S/verify.mjs $P --scenes 05,11 --dense # after a fix: snapshots of those scenes only (the check still covers all)
node $S/verify.mjs $P --review               # optional: scene midpoints in snaps/review/ (off by default: the dense sheets show more)
node $S/verify.mjs $P --scenes 05 --dense --small   # smaller sheet tiles (240 x 427): cheaper to read on a re-check
node $S/verify.mjs $P --changed              # the fix loop's re-check: only scenes whose source changed, one snaps/round.jpg
node $S/patch.mjs $P --verify                # apply $P/.patch (every edit of the round) and run verify --changed: one call
```
**Run the full `--dense --cuts` pass once**, for the first review. After that, never re-run it in full: after a fix that only touched the check (an overlap, a warning), plain `verify.mjs $P`; after a visual fix, `--changed` (add `--cuts` for the cuts into and out of the changed scenes), and read only `snaps/round.jpg`. A second full pass costs the most tokens after the docs and rarely finds anything new. The midpoint sheet (`--review`) is off by default: it repeats what the dense sheets show.

### 7.0 The fix loop (after the first full verify)

The fix loop is the most expensive stage of a reel (it can run to well over a hundred calls). Its cost is the number of round trips, so each round has to carry as many fixes as possible. The fixes themselves (what moves, where, which colour) stay your design decisions; the tools only remove the mechanical calls around them.

1. **Start it in a fresh session** once every scene is written and the first `--dense --cuts` review is done. Bring the project path and the open findings; leave the writing session's doc reads, direction.md and scene drafts behind. Each scene's header comment already says what its beat is, so don't re-read the whole direction.md; open only the hit rows a finding names.
2. **Collect every finding of the round first**: the verify report (all blocking problems in one list: coverage → lines, check findings with `src:` and known fix, frame-0) plus what you see in `snaps/round.jpg`. Read the image once.
3. **Write all the fixes into one `$P/.patch`** with the Write tool and apply it with `node $S/patch.mjs $P --verify`. One block per change, any number of files:
   ```
   @@ scripts/scenes/02-twist.cjs
   <<<<<<< OLD
   const S2 = { x: 780, y: 150, w: 260 };
   =======
   const S2 = { x: 700, y: 120, w: 360 };
   >>>>>>> NEW
   <<<<<<< OLD all
   ease: "power2.inOut"
   =======
   ease: E.cam
   >>>>>>> NEW
   @@ scripts/scenes/_world.cjs
   <<<<<<< OLD
   ...
   ```
   OLD must match exactly once (`OLD all`: every occurrence). Nothing is written unless every block matches; a miss prints the closest line. `#` lines are comments. No quoting or escaping of any kind: the text between the markers is used as it is. The patch file is deleted after a clean apply.
4. **`patch.mjs --verify` runs `verify.mjs --changed`**: the check on the whole project, then snapshots only of the scenes whose source changed (the scene file, every project module it requires, the assets they name, timing.json; state in `snaps/.verify-state.json`), stacked into one `snaps/round.jpg` (`round-2.jpg` ... when tall). Nothing changed → no snapshots. Add `--cuts` after `--verify` for the cuts of the changed scenes.
5. A finding marked `⟳ round N` survived the last fix: the symptom moved but the cause stayed. Read its `src:` lines and the known fix before trying again.
6. Don't run `build-scenes.cjs` before verify (verify builds first), and don't open a scene's sheet when its scene didn't change.
1. It fails on any build check, check error **or warning**. The check runs as JSON, and verify prints a one-line summary per section plus only the errors and warnings, each with its scene, time, selector, message and fix (`--infos` adds the info findings; the full report path is printed). A cold first load that hits `Navigation timeout` is retried once automatically with a longer timeout. Coverage, check and frame-0 all run before verify fails, so one round lists every blocking problem; each check finding also prints `src:` (the scene lines its selector points at), the known fix for its rule, and `⟳ round N` when the same finding survived the last fix; `snaps/findings.json` holds the list. Known fixes (verify prints these next to the finding):
   - `missing_local_asset … repo-header.png`: step 4 isn't done yet.
   - `gsap_timeline_set_initial_hide`: move the hides to `gsap.set` outside the timeline.
   - `negative_z_index`: restructure the elements; don't use z-index −1.
   - A contrast failure on a dark-filled element fading in: use a clipPath wipe or a `tl.set` swap instead of an opacity fade.
   - `duplicate_media_discovery_risk` (the same img src with the same start and duration): draw the second copy as a CSS `background: url(...)` (the lens inset does this).
   - `overlapping_gsap_tweens`: two tweens on the same property of one element overlap in time (typically a zoom in and its zoom out). Retime them so one ends before the other starts.
   - `gsap_repeated_fromto_without_baseline` on a drop + fade pair: use `dropIn` / `assemble`.
   - `gsap_tween_tail` on `span.kw`: a label's exit starts before its rise ends; use `L.kspan()`.
   - `Navigation timeout of 10000 ms exceeded` on the first run after a build: a cold load of heavy screenshots, not a composition error. verify retries once with `--timeout=40000`; if that fails too, look for a genuinely broken asset.
1b. **Direction coverage** (only when `$P/direction.md` exists), right after the build: verify runs `reel-direction/scripts/hits.mjs $P --coverage`. It fails on a hit whose cue time is off the voice, and on a hit that no scene tags (`// H07`) and `direction-deviations.md` doesn't list. Each missing hit gets a `→` line naming its scene file and local time, so all of them go into one `.patch` (tags) or one edit of `direction-deviations.md` (the reason is yours to write). Tag it or log the deviation; don't delete hits from the brief to pass. A coverage failure no longer stops verify before the check: both are reported in the same round.
1a. **Frame-0 check** (DESIGN.md 6.0), right after the check: one snapshot at 0.5 s (`snaps/frame0/`). At least **1.5%** of the field (x 24–1056, y 270–1340) must be line work, so the hook's main object and its number are on screen by then. Reels that open full measure 2–4%; reels that open on an empty grid measure under 1%. If it fails, draw the hook's main object at frame 0, or finish its entrance by 0.5 s, and let only secondary parts draw in after. `--allow-sparse-open` turns the failure into a warning, only when the user asks for a deliberately empty opening.
2. `GEMINI_API_KEY` is removed from the environment, so nothing leaves the machine. `--dense` takes a frame every 0.6 s and builds **one contact sheet per scene**, `snaps/dense/<scene-id>.jpg` (frames left to right, top to bottom; `snaps/dense/index.md` lists each sheet's times). Midpoints miss what happens between them (a label that never leaves, a trim drawn too early, two objects crossing mid-move). Read every sheet once (against the storyboard, when there is one). After a fix, re-run with `--scenes <the changed ones>` and read only their sheets.
   The 0.6 s grid skips straight over the cuts, and cuts are where morph, carry, implode and seed bugs show. `verify.mjs $P --cuts` adds **one row of 7 frames across every cut**, `snaps/cuts/NN-NN.jpg` (`index.md` lists the times): framed on the handoff (t0, mid-out, the cut, mid-in, land, land + 0.3) when `_plan.cjs` has one, else around the scene start (an implode, a hold cut or a fade). Read them once before the preview; with `--scenes` only the cuts into or out of those scenes are taken.
2b. **Still frames** (`verify.mjs $P --still`, or part of `--dense`): verify samples the whole frame every 0.2 s and warns on any stretch where nothing changes for longer than 1.2 s (DESIGN.md 0.1), with the scene and the times. A hold on a key number may run to 2 s; anything else gets a move, a push-in or the next beat earlier. It is a warning, so it doesn't block the preview, but fix it unless the brief asks for the stillness.
3. **Visual self-review (judgement):** while reading the dense sheets, go through the DESIGN.md section 9 checklist. Check for: no overlaps; art centred in the grid field; at most 10% lime; no header or hero word; captions readable; screenshot outlines; CTA cursor not over the text. Fix and run verify again.

## 8. Preview → **GATE 2**

1. `npx --yes hyperframes@0.8.156 preview --background` (from `$P`), then `preview --status`. Give the user the Studio URL (`http://localhost:<port>/#project/<slug>`).
2. Tell them they can edit directly in Studio. **Stop and wait for their approval.** Apply feedback in the scene files or the script, rebuild, re-verify and refresh. (If the script text changes, re-run `audio.mjs` from `tts`.)

## 8.1 Thumbnail (the reel's cover) **[script: `thumbnail.mjs`]**

`thumbnail/template.txt` (from the kit; an older project gets it on the first run) draws a 1080×1920 canvas. Fill in `T`, `IMG` and `hero()`, then `node $S/thumbnail.mjs $P` writes `thumbnail.html` (with an Export button) and `preview.png`. Read the PNG once, and once more after a change. From top to bottom:

1. **Text on top.** One or two short lines saying what it is, in plain words ("SCREEN / RECORDER", "RUN LINUX / ON ANDROID"): Inter 800, white, capitals, centred, **144–200 px**, as large as fits 960 px wide (the template fits it). Under about 130 px the line is too long: shorten it. About 10 letters a line.
2. **The difference, in one lime pill** right under it ("70× SMALLER THAN OBS", "WITHOUT ROOT"): Inter 800, **82 px**, `#111` on `#d3f654`, at most about 20 letters. It has to be true and said in the reel.
3. **Then the image.** The product itself, large (900–1000 px wide), from y ≈ 870 to 1620 at the lowest: the reel's own screenshot or device, showing something colourful and real. One object may stand out in front of it, overlapping its lower right (the app's tile, a character from the reel). No other text, no arrows, no collage.
4. **The size tag only when the size is a highlight** (a tiny app, very little RAM, a number the script makes a point of). Otherwise leave `tag: null`. It is a white tilted badge at the lower left: the number at 92 px, "free app" and the platform logos at 38 px under it. It mustn't cover the part of the image that explains the product.
5. **Background: a glow in the product's own colour.** `T.glow` = the identity colour from its logo or UI, deep enough for white text, and a dark shade of the same hue; it fades to `#0b0b0e` at the edges. Used so far: blue `#1f47c4` / `#101c4a` (Obs Lite), purple `#4a24b8` / `#1c1140` (wlinux), rust `#9a3716` / `#35160f` (framerust). A black or white logo: take the reel's accent colour.

Everything that matters stays inside **y 285–1635**, the 4:5 crop the profile grid shows (the page's checkbox draws it).

## 9. Render (only after an explicit "render it") **[script: `render.mjs`]**

- `node $S/render.mjs $P` → `renders/<slug>.mp4` at 30 fps / standard, then checks 1080×1920, length = total, an audio stream and integrated loudness (−22…−12 LUFS).
- The user can also export from Studio (30 fps, mp4, standard).
- `preview --stop` when finished.

---

## 10. Deterministic scripts (`scripts/`)

All of them take the project dir as the first argument (except `setup` and `scaffold`) and read `scripts/config.json` merged with `scripts/config.local.json` (`_common.mjs` helpers; model checks in `models.mjs`, pinned files in `models.json`).

| Script | Does | In → Out |
|---|---|---|
| `setup.mjs [--quick] [--voice] [--install-runtime]` | (`--voice`: skips Python and Kokoro for a user recording) Doctor: tools, Python packages, models (size + sha256), Parakeet cache + runtime, music bed, and `kit/API.md` in step with the kit lib. Prints download links for anything missing; never downloads a model | machine → ready / numbered fix list |
| `scaffold.mjs <url> [--slug]` | Copies `kit/` (minus `examples/`) and the music bed into `<videosDir>/<slug>/`; meta, package, `reel.json`, folders (incl. `storyboard/`) | URL → project skeleton |
| `intake.mjs` | `gh api` metadata, raw README, image list (badges removed, stack logos split out), releases, languages (and an unused `facts.md` skeleton) | `reel.json` → `research/*` |
| `tts.py` | Kokoro af_heart 1.14, trim, 0.3 s gaps, loudnorm −16 LUFS / 48 kHz, 87.5 s voice limit | `lines.json` → `narration.wav`, `narration.json` |
| `transcribe.mjs` | Parakeet; cache filled from `models/parakeet/` (links printed if missing), word-count check | wav → `transcript.json` |
| `align.mjs` | Character-level script↔ASR alignment, line clamping, weak-word report | → `words.json` |
| `timing.mjs` | Scene slots, total, music split, loudness-matched bed volume, beat grid, word cues | → `timing.json`, `cues.md` |
| `captions.mjs` | Karaoke captions: blur-in words, bold newest word, lime keyword boxes (`reel.json` → `captions.keywords`); balanced 4 words / 24 chars, two lines over 14 (`reel.json` → `captions` overrides; `starts` sets the groups by hand) | → `compositions/captions.html` |
| `assemble.mjs` | Root index + bg grid | → `index.html`, `compositions/bg.html` |
| `plan.mjs [--force]` | The `_plan.cjs` stub (a call to `L.plan`); never overwrites without `--force` | `timing.json` → `scripts/scenes/_plan.cjs` |
| `voice.mjs <file> [--tighten]` | Your own recording instead of Kokoro: copy, (`--tighten`: pauses cut to 0.18 s in the same pass,) the same loudnorm, transcribe, align twice (line spans from the words), `narration.json` `source: user` | recording → `narration.wav`, `narration.json`, `words.json` |
| `audio.mjs [--from step] [--voice file] [--tighten] [--tts]` | Runs tts → transcribe → align → timing → captions → assemble in order (`--voice`: `voice.mjs` replaces tts → transcribe → align, `--tighten` cuts its pauses in the same loudnorm pass; plan is no longer a step; a user-voice project is never re-voiced by Kokoro unless `--tts`) | `lines.json` (+ recording) → assembled project |
| `capture.mjs [--with tall,card] [--only …] [--site url] [--blur W:H:X:Y] [--tall px]` | Every GitHub capture in headless Chrome (`_cdp.mjs`, no MCP): repo header, README 9:16, README images + a labelled sheet; the tall README and blurred social card only with `--with`; prints an inventory and the tall shot's headings | `reel.json`, `images.json` → `assets/shots/*`, `renders/*-readme-9x16.png` |
| `peek.mjs <image> [--grid] [--crop] [--w]` | A pink grid labelled in the image's own px, for reading regions in one look | image → `research/_peek-<name>.jpg` |
| `lines.mjs <Script.txt> [--ids a,b,…] [--split sentence\|para]` | The given script → `lines.json` (labels dropped, quotes straightened, one line per sentence), `reel.json` → `cta.keyword` from the CTA line | `Script.txt` → `script/lines.json` |
| `logos.mjs <name=slug:variant …> [--ui icons] [--ink #hex]` | thesvg CDN logos with variant fallback, ink copies of one-colour marks, UI icons, the repo icon copied; prints each file's colours | → `assets/logos/`, `assets/icons/` |
| `crop.mjs <spec> [--clean] [--sheet]` | Bounds-checked ffmpeg crops, size report; `--sheet`: one labelled check sheet `research/_peek-crops.jpg` | `_raw-*.png` → `assets/shots/*.png` (subfolders like `site/` allowed) |
| `verify.mjs [--changed] [--dense] [--cuts] [--review] [--scenes a,b] [--small] [--infos] [--allow-sparse-open]` | `build-scenes` (+ id and box checks) → direction coverage → `check --strict --json` with a compact report (`src:` lines, known fix, `⟳ round N`) → frame-0 check (≥ 1.5% of the field drawn at 0.5 s); all blocking problems reported together → snapshots only when asked (`--dense`: a frame every 0.6 s, one sheet per scene; `--cuts`: one row of frames across every cut; `--review`: scene midpoints; `--scenes`: only those scenes; `--changed`: only scenes whose source changed, implies `--dense --small`). With `--changed`/`--scenes` the round's sheets are stacked into `snaps/round.jpg`. `--no-snap` is still accepted (the default now) | project → pass/fail (+ `snaps/round.jpg`, `snaps/findings.json`, `snaps/dense/<scene-id>.jpg`, `snaps/cuts/NN-NN.jpg`, `snaps/review/`) |
| `compare.mjs [--at 2.3,19.5] [--build]` | Every storyboard key frame beside the reel at the same second, with a likeness score; lists the pairs that differ | `make-storyboard.cjs` exports + project → `snaps/compare/pairs-N.jpg` |
| `thumbnail.mjs` | The cover: embeds the template's files, draws it in headless Chrome, warns about text that is too small | `thumbnail/template.txt` → `thumbnail.html`, `preview.png` |
| `patch.mjs [patchFile] [--dry] [--keep] [--verify [flags]]` | Every OLD/NEW block of `$P/.patch` (any number of files) checked first, then written; nothing written on any miss (prints the closest line). `--verify` runs `verify.mjs --changed` after (or the flags given) | `.patch` → edited project files |
| `api.mjs [--check] [--show a,b [--src]]` | Regenerates `kit/API.md` from the kit lib's comments, with each builder's `opts:` (`--check`: fails when it's stale; `setup.mjs` regenerates it then); `--show` prints just the named entries (opts, ids, `--src` their source) | kit lib → `kit/API.md` |
| `render.mjs [--quality q]` | Render + ffprobe/ebur128 checks | project → `renders/<slug>.mp4` |

In the project (from the kit): `API.md` (the lib reference), `scripts/build-scenes.cjs` (driver; also writes `compositions/bg.html` with the frame chrome, and runs the duplicate-id and box checks), `scripts/lib/reel-lib.cjs` (the iso objects, the v4 motion layer and the move-list helpers; every helper uses the `E` eases and the move list's timings), `scripts/scenes/_cta.cjs` (fixed CTA).

**Still judgement (Claude does these, guided by the docs):** reading the repo for what the scenes draw, splitting the given script into lines, choosing which screenshots to take and how to crop them, writing each `scenes/NN-<id>.cjs` (DESIGN.md), and the visual review against DESIGN.md's section 9 checklist.
