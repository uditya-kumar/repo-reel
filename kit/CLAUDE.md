# A repo-reel project

One Instagram reel (1080 x 1920, 30 fps) made with the `/repo-reel` skill: read its `SKILL.md` first.

- `storyboard/make-storyboard.cjs` holds every drawing. `scripts/scenes/*.cjs` import them and only add motion.
- `compositions/`, `index.html`, `storyboard/storyboard.htm` and `assets/js/caption-theme.js` are generated: change their source, not them.
- `script/`: lines, word times (`cues.md`), hits, settings (`reel.json`). Every kit piece and helper: `kit/API.md` in the skill.
- Keep this folder lean: test frames and one-off scripts go to the system's temp folder; only a finished asset comes in here.
- Never render from here unless the user says so.
