# Phase 1: setup and assets

In: a GitHub link, the script (`Script.txt`), usually the user's voice recording. Out: a project with audio, word times, captions, screenshots and logos, and one short inventory. No design decisions here, no scenes, no storyboard. `$S` = the skill's `scripts/` folder.

## Steps
1. **Check the machine:** `node $S/setup.mjs --quick` (add `--voice` when the user has their own recording: it skips Python and Kokoro). On a failure show the user its fix list with the links, and stop.
2. **Create the project:** `node $S/scaffold.mjs <github url> [--slug name]`. It prints the folder: that is `$P`.
3. **Repo facts:** `node $S/intake.mjs $P` → `research/repo.json`, `README.md`, `images.json`.
4. **Script to lines:** `node $S/lines.mjs $P <Script.txt> --ids hook,twist,meet,…,cta`. One id per sentence; run it without `--ids` first if you're unsure how it splits (`--split para` = one line per paragraph). It also sets the CTA keyword. Never retype the script.
5. **Audio, word times, captions:**
   - the user's recording: `node $S/audio.mjs $P --voice <file>` (`--tighten` when they want the pauses cut);
   - no recording: `node $S/audio.mjs $P` (Kokoro's voice).
   It prints how the voice differs from the script. **The voice wins:** `Script.txt` may still hold the last reel. If it clearly differs, make the lines from what is said, spelled as the repo spells it, and tell the user.
6. **Captures:** `node $S/capture.mjs $P`: the repo header (used by the CTA), the README images, and the product's own website when the repo names one (`--site <url>` for another address, `--site none` to skip). Look at `research/_peek-images.jpg` and `research/_peek-site-N.jpg` once.
7. **Logos and icons:** `node $S/logos.mjs $P <name=slug:variant …> --ui <icon,icon>` for every product and platform the script names, e.g. `vscode=visual-studio-code windows linux --ui folder,record`. It prints the colours of each file. For a slug it reports missing, try its suggestion once, then the product's own site or repo, then leave it out and say so.
8. **Crops:** read the coordinates off the peeks' grids, put all of them in one `research/crops.json` (`[{ "in": "site/_raw-full.png", "out": "site-app-window.png", "crop": "W:H:X:Y" }]`, paths from `assets/shots/`), then `node $S/crop.mjs $P research/crops.json --clean --sheet`. Look at `research/_peek-crops.jpg` once; re-crop only what is cut off. Want: the real product UI, frontal, whole, sharp, at least 840 px wide.
9. **Clean up** when the crops are right: `node $S/tidy.mjs $P` (removes the peeks and raw page captures).

Steps 6 and 7 don't depend on each other: run them in one message. Use a browser tool only for what no script can do (a tab to click, a tilted mock-up to flatten), and only if the script needs that shot.

## Hand over
Write `$P/research/assets.md`, and show the same table to the user:
- each file → what it shows → its size → the line it could prove;
- the product's identity colours as `logos.mjs` printed them;
- what is missing, and anything private in the user's own screenshots (names, mails, tokens).

Then stop: "Next: a fresh session with `/reel-direction` on this folder, then `/repo-reel <folder>` in that same session for the storyboard."

## If something fails
| | |
|---|---|
| `transcribe` says the word count is off | the script file isn't this voice's script: build the lines from the voice |
| wrong word times for a name | fix the word in `assets/audio/words.json`, then `node $S/audio.mjs $P --from timing` |
| reel over 90 s | tell the user; the script goes back to `/repo-script` |
| a README image is skipped | it isn't an image a browser can show; note it in the inventory |
| no music | the user puts one track into the skill's `music/` folder |
