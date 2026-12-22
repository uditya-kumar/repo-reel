# repo-reel

A Claude Code skill that turns a GitHub repo link into a faceless vertical reel (1080 × 1920, about 50 s) about
that repo: `/repo-reel <github url>`. It works with two sibling skills: `/repo-script` writes the narration and
`/reel-direction` writes the motion plan (`direction.md`) that this skill builds.

- `SKILL.md`: what the skill does and its hard rules. Start here.
- `DESIGN.md`: how every frame looks and moves. Section 0 holds the core rules, the shared move list and the two
  world styles (line world and lit world).
- `WORKFLOW.md`: the step-by-step pipeline and its scripts.
- `kit/`: the project template every reel is built from (`kit/API.md` lists every helper).

## Setup for a new user

Nothing here assumes an existing project folder or earlier reels; a fresh machine needs only the steps below.

1. **Install the skills.** Put this folder at `~/.claude/skills/repo-reel/` and the reel-direction repo beside it at
   `~/.claude/skills/reel-direction/` (verify.mjs runs `../reel-direction/scripts/hits.mjs`). `/repo-script` is
   needed to write the narration.
2. **Tools.** Node 18 or newer, ffmpeg and ffprobe on the PATH, Google Chrome (HyperFrames uses it to preview,
   snapshot and render; screenshots also need the Chrome DevTools MCP server in Claude Code), and Python 3.10+ with `pip install kokoro-onnx==0.6.1 soundfile numpy` for the built-in
   voice. HyperFrames itself runs through `npx` at the pinned version; nothing to install.
3. **Models (you download them; the skill never does).** Kokoro (text to speech) goes in `models/kokoro/` and
   Parakeet (word timings) in `models/parakeet/`. The exact files, links and checksums are in the README in each
   folder and in `scripts/models.json`. If you record your own voice, Kokoro and Python aren't needed.
4. **Music.** Put one background track in `music/` (40–60 s, licensed for social media). None ships with the skill.
5. **Local settings (optional).** Copy `scripts/config.local.example.json` to `scripts/config.local.json` to set
   this machine's `python`, `videosDir` (where reel projects go, default `~/repo-reels/`), `modelsDir` or
   `music.file`. It is gitignored.
6. **Check.** Run `node scripts/setup.mjs` (from this folder). It lists anything missing, with download links,
   and exits non-zero until everything is in place. Then run `/repo-reel <github url>` in Claude Code.

## 3D images (lit world)

A reel in the lit world (DESIGN.md 0.3) shows rendered 3D objects on a near-black floor. Where those images come
from is your choice; the skill doesn't make or download them. Some options:

- **Blender:** model and render the object yourself, with full control of light and material.
- **Spline:** build the object in the browser and export a PNG.
- **An image model:** generate the object from a prompt, then cut it out.

Whichever you use, export PNGs with a transparent background, lit from the upper left (DESIGN.md 5.10, one light
rig), at least 1080 px on the long side, and put them in the reel project's `assets/3d/`. A scene places them like
any other image. Without images, the lit world can still be built from `kit/scripts/lib/lit.cjs` objects.
