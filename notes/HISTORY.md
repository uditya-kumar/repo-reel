# History of the repo-reel style (not loaded by the skill)

This file keeps where the rules in DESIGN.md came from, so DESIGN.md can stay a plain rule book. No step of the
skill reads it. Use it only to understand why a rule exists before changing it.

## Where the rules came from
- **Line world.** The isometric line style began as one early reel turned into rules (the "v3" look), with frames
  and contact sheets kept as a quality bar. Those frames were removed from `references/` when the style moved on.
- **v4 motion layer** (match cuts, morph frames, carried elements, motion blur) and the **crafted objects** came
  from a reel about a request router; the scenes are in `kit/examples/v4/` and `kit/examples/crafted/`.
- **Screenshot motion** (zoom inside a window, screen push, converge, detail lens, stretch tether) came from a reel
  about a multi-agent app; the scenes are in `kit/examples/paseo/`.
- **v5 implode cut** and the **frame chrome** came from a later reel; the scenes are in `kit/examples/uncensored/`.
- **Drawn app UI in light mode** (a simplified replica of the real UI, with a cursor for every click) became the
  default in November 2026, after placeholder UI was rejected. The dark pieces in `ui.cjs` and
  `kit/examples/replica/` came from an app-cloning reel.
- **Karaoke captions** replaced plate captions in November 2026.
- **Mass objects, drop dust, frame swap and frame drop** were added in December 2026; drop dust with no bounce and
  the default CTA became fixed in every reel.
- **Scenes from the storyboard's drawing code**, `compare.mjs` and the **thumbnail** step were added on 2026-12-24 from the
  Obs Lite reel, where importing the storyboard's functions made all its frames match; covers follow wlinux and framerust.
- **Lit tier** was added in December 2026 (`kit/scripts/lib/lit.cjs`, `kit/examples/lit/`); the coloured floor
  outline under a subject was tried and removed.
- **Opening data.** The 0–12 s rules (hook object on screen by 0.5 s, no dense page before about 12 s) came from
  the channel's own retention numbers: reels that opened on a full frame skipped less than ones that drew in from
  an empty grid, and the beat after the hook lost the most viewers.

## The December 2026 pace change
A study of faster reels led to these changes (this PR's era):
- Core rules: one subject per beat, something changes every 0.5–0.8 s, nothing still past about 1.2 s.
- One shared move list with fixed timings, used by repo-reel and reel-direction.
- Quicker moves: entrances 0.2–0.3 s, exits 0.13–0.2 s with motion blur, whip-off with push-in allowed.
- The scale dive: one continuous multi-level zoom, once per reel.
- The lit world style (rendered 3D on a near-black floor, no hard cuts), with the 3D-render ban lifted for it.
- "Lots of empty page" (40–45% empty) was replaced by "one subject fills the frame".
- The old reel names and project folders were taken out of the skill files and kept here in summary.
