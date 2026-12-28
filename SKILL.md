---
name: repo-reel
description: Turn a GitHub repo link into a faceless (about 50 s, at most 90 s) "underrated tools" Instagram Reel (1080x1920) in the repo-reel style - big lit objects on a near-black ground, real screenshots, a plain on-screen headline, karaoke captions and a Comment-keyword CTA. Three phases, each its own session - setup and assets, storyboard (after /reel-direction), animation. Use when the user runs /repo-reel <github url>, asks for a reel/short about a GitHub repo or open-source tool, or asks to collect the assets, draw or change the storyboard, animate it, fix the preview, or make the thumbnail of such a reel.
---

# /repo-reel <github link or project folder>

One reel about one repo. The script comes from `/repo-script`, the motion plan from `/reel-direction`; this skill collects the assets, draws the storyboard, animates it and checks it. `$S` = this skill's `scripts/` folder, `$P` = the reel project.

## Find the phase, read only its file

Each phase is one session with its own model, and leaves everything the next one needs in the project folder.

| Phase | Usual model | You are here when | Read |
|---|---|---|---|
| **1. Setup and assets** | Haiku | there is a repo link and a script, and no project or no assets yet | `workflow/1-setup.md` |
| **2. Direction and storyboard** | Opus | assets are in, no finished storyboard | `workflow/2-storyboard.md` + `DESIGN.md` |
| **3. Animate, check, thumbnail, render commands** | Sonnet | the storyboard is approved | `workflow/3-animate.md` (+ `DESIGN.md` 7) |

The user's words win over this table. At the end of a phase, say what is done and what starts the next session (`/repo-reel <project folder>`), then stop; don't run on into the next phase unless asked to. The direction and the storyboard are one phase: same session, never a fresh one between them.

## Hard rules
1. **The script is given.** Never write, change or re-time the narration.
2. **Never invent facts.** Every claim and number on screen comes from the script, the README, the docs or repo metadata.
3. **The direction sets the look, `DESIGN.md` fills the gaps.** Its core rules (0.1) always hold: one subject per beat, something changes every 0.5–0.8 s, hook object and headline up by 0.5 s, drops with white dust and no bounce, the kit's CTA with nothing added.
4. **The storyboard is the source.** Scenes import its drawing code and only add motion; nothing is redrawn or copied into a scene. A change to how something looks is made in `storyboard/make-storyboard.cjs`.
5. **Two stops for the user:** their OK on the storyboard, and on the Studio preview. Don't build scenes before the first.
6. **Never render.** Give the user the two commands (`workflow/3-animate.md`).
7. **Never download models, music or other large files.** `setup.mjs` prints the links; the user decides.
8. **Each reel adds something new** (an object, a scene idea, a move), built inside the project. It gets into this skill only when the user says so in words like "add it to repo-reel"; "looks good" isn't that. Then: put it in `references/pieces/` or `kit/`, run `node $S/api.mjs`, report the files changed.
9. **A finished reel is frozen.** Don't edit old projects, and don't take rules or code from them; what is worth reusing is in `references/`.

## Spend tokens on the picture, not on the plumbing
Creative work (the idea, objects, frames, motion) gets all the thought it needs. Everything else is a script or one call.
- **Run the scripts,** never redo their work by hand: setup, scaffold, lines, audio, capture, logos, crop, storyboard, build, verify, compare, look, patch, sfx, thumbnail, tidy. They print what to do next.
- **Batch.** Independent calls go in one message; all fixes of a round go in one `.patch` (`node $S/patch.mjs $P --verify`).
- **Write a file once,** then change only the lines that change. Use Write, Edit and `patch.mjs` for code, not shell heredocs or `sed`: quotes break there.
- **Look at sheets, not single images:** one labelled sheet per step, and only the frames that changed after a fix.
- **Look things up by name:** `node $S/api.mjs --show enter,phone,cube [--src]` instead of opening `reel-lib.cjs`, `lit.cjs` or `references/pieces/showpieces.cjs`. Don't print `words.json` or whole libraries; word times are in `script/cues.md`.
- **No MCP and no browser tools by default.** The scripts capture sites and fetch logos.

## What is in this folder
| Path | What |
|---|---|
| `workflow/1-setup.md`, `2-storyboard.md`, `3-animate.md` | the steps of each phase, with their commands |
| `DESIGN.md` | the look, the move list, motion, captions, checklist |
| `references/` | how good looks: `style/` (four finished reels as sheets), `examples/obslite/` (a full storyboard and its scenes), `pieces/` (big lit objects, with code). `references/README.md` says when to open what |
| `kit/` | the project template; `kit/API.md` lists every piece and helper |
| `scripts/` | the pipeline; settings in `config.json`, this machine's in `config.local.json` |
| `models/`, `music/` | the user's own files (READMEs list links) |
| `README.md`, `notes/HISTORY.md` | for people: installing, how the style came about. No phase reads them |
