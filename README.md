# repo-reel

A Claude Code skill that turns a GitHub repo link into a faceless vertical reel (1080 x 1920, about 50 s) about that repo. It works with two sibling skills: `/repo-script` writes the narration, `/reel-direction` the motion plan.

A reel is made in three sessions, each on the cheapest model that does that part well:

| Session | Model | What happens |
|---|---|---|
| 1. `/repo-reel <github url>` + script and voice | Haiku | project, word times, captions, screenshots, logos |
| 2. `/reel-direction`, then `/repo-reel <folder>` | Opus | the direction and the storyboard, refined with you |
| 3. `/repo-reel <folder>` | Sonnet | the storyboard's drawings are animated, checked and previewed; cover and render commands |

`SKILL.md` is the entry, `workflow/` has one file per session, `DESIGN.md` is the look, `references/` shows it, `kit/` is the project template, `scripts/` the pipeline.

## Setup on a new machine
Nothing here needs older reels or another folder of the author's.

1. **Skills.** This folder goes to `~/.claude/skills/repo-reel/`, reel-direction beside it at `~/.claude/skills/reel-direction/` (`verify.mjs` runs its `scripts/hits.mjs`). `/repo-script` writes scripts; you can also bring your own.
2. **Tools.** Node 22 or newer, ffmpeg and ffprobe on the PATH, Google Chrome, the GitHub CLI (`gh auth login`). For the built-in voice also Python 3.10+ with `pip install kokoro-onnx==0.6.1 soundfile numpy`. HyperFrames runs through `npx` at a pinned version.
3. **Models (you download them, the skill never does).** Parakeet (word times) in `models/parakeet/`; Kokoro (voice) in `models/kokoro/`, not needed if you record yourself. Links and checksums: the README in each folder.
4. **Music.** One track in `music/` (40-60 s, licensed for social media).
5. **Settings (optional).** Copy `scripts/config.local.example.json` to `scripts/config.local.json`: `videosDir` (where projects go, default `~/repo-reels/`), `python`, `music.file`. It is this machine's own file: leave it out when you pass the skill on.
6. **Check:** `node scripts/setup.mjs` lists anything missing.

## 3D images
The kit draws its lit objects in html and svg. Rendered ones also work: transparent PNGs, lit from the upper left, at least 1080 px on the long side, in the project's `assets/3d/`.
