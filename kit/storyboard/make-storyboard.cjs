// The reel's storyboard and its drawing code: the scenes import the pieces below through scripts/lib/board.cjs.
// Draw here, never in a scene. Run: node $S/storyboard.mjs $P   (writes storyboard.htm + one checked sheet)
// How it works, with the rules: workflow/2-storyboard.md. A finished one: references/examples/obslite/ in the skill.
const B = require("./storyboard-lib.cjs");
const { box, txt, svg, group, img, headline, label, tag, tile, monitor, phone, shot, cursor, dust, metal, GROUND, cta } = B;

// ---- identity colours (one per concept, from the direction) ----
const COL = {};

// ---- pieces: one function or const per thing that moves on its own in the reel ----

// ---- grounds, by reel second (a css background; light: true turns the captions dark) ----
const GROUNDS = [{ from: 0, css: GROUND.dark() }];

// ---- frames: one per key moment, t in reel seconds, built only from the pieces above ----
const SC = [
  // { id: "hook", join: "what carries the cut", f: [
  //   { t: 0.1, hits: ["H01"], title: "", what: "", sfx: "", art: headline("…", "…") + hero(), arrows: ["M540 420V486"] },
  // ] },
  // { id: "cta", f: [{ t: 0, hits: [], title: "Comment", what: "", art: cta("before") }, { t: 0, title: "The click", what: "", art: cta("after") }] },
];

const { FRAMES, DEFS, CSS, write } = B.book({ title: "TODO", lead: "", SC, GROUNDS });
// every piece a scene will need, by name
module.exports = { COL, FRAMES, GROUNDS, DEFS, CSS };
if (require.main === module) write();
