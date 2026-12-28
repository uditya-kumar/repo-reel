// Builds compositions/scenes/*.html for this reel. Run: node scripts/build-scenes.cjs
// Timing comes from script/timing.json. Each scene's motion lives in scripts/scenes/NN-<id>.cjs:
//   module.exports = (L, s, reel) => { const B = require("../lib/board.cjs")(s), { SB, Y } = B; ... return B.done(html); }
//   s = { id, p, n, line, start, dur, words, at(word, nth) }, reel = script/reel.json. The plain return value is
//   { html, anim, svg?, over?, cam?, fade?, lift?, capLight?, boxes?, overlapOk? }.
// The last scene uses scenes/_cta.cjs unless NN-<id>.cjs exists. Missing scenes render a TODO placeholder.
// It also writes compositions/bg.html: the storyboard's grounds and shared svg defs.
// Build-time checks (each fails the build with the fix in the message, before any check or snapshot):
//   - duplicate ids, within a scene or across scenes (one of them would silently animate the wrong element);
//   - declared boxes: a scene may return boxes: [{ id, r: [x, y, w, h], t?: [t0, t1] }] and overlapOk: [[idA, idB]].
//     Boxes that overlap while both are on screen fail, and so do boxes that leave the field (x 40..1040, y 170..1305).
//   - a scene with a light ground of its own (lit.cjs ground "page" / "studio") must return capLight: true (the whole
//     scene) or [[t0, t1], ...] (scene seconds), so the captions switch to dark ink over it. Light GROUNDS of the
//     storyboard do that by themselves.
// It also writes assets/js/caption-theme.js from every scene's capLight (read by compositions/captions.html).
const fs = require("fs");
const path = require("path");
const L = require("./lib/reel-lib.cjs");
const board = require("./lib/board.cjs");

const ROOT = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const timing = read("script/timing.json");
const words = read("assets/audio/words.json");
const reel = fs.existsSync(path.join(ROOT, "script/reel.json")) ? read("script/reel.json") : {};
const OUT = path.join(ROOT, "compositions/scenes");
const SRC = path.join(__dirname, "scenes");
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".html")) fs.unlinkSync(path.join(OUT, f));

let todo = 0;
const capLight = [];
const ids = new Map(), errs = [];
function checkIds(sid, html) {
  const seen = new Set();
  for (const m of html.matchAll(/\sid="([^"$]+)"/g)) {
    const id = m[1];
    if (id === "root") continue;   // every composition's own root
    if (seen.has(id)) errs.push(`${sid}: id "${id}" is used twice (rename one: a duplicate id silently animates the wrong element)`);
    else if (ids.has(id)) errs.push(`${sid}: id "${id}" is also used in ${ids.get(id)}`);
    seen.add(id); ids.set(id, sid);
  }
}
// a box's shape as a convex polygon: r = [x, y, w, h] or [[x, y], ...]
const poly = (r) => (Array.isArray(r[0]) ? r : [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]]);
// how far two convex polygons overlap (separating axis test): 0 when apart, else the smallest push that parts them
function depth(A, B) {
  let best = Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length], n = [y1 - y2, x2 - x1], L = Math.hypot(n[0], n[1]) || 1;
    const pr = (Q) => Q.map((q) => (q[0] * n[0] + q[1] * n[1]) / L), a = pr(A), b = pr(B);
    const d = Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b));
    if (d <= 0) return 0;
    best = Math.min(best, d);
  }
  return best;
}
function checkBoxes(sid, o, lift, dur) {
  const B = (o.boxes || []).map((b) => ({ ...b, P: poly(b.r) })), allowed = new Set((o.overlapOk || []).map((pr) => [...pr].sort().join("|")));
  for (const b of B) {
    const xs = b.P.map((p) => p[0]), ys = b.P.map((p) => p[1] + lift);
    if (Math.min(...xs) < 39.5 || Math.max(...xs) > 1040.5 || Math.min(...ys) < 169.5 || Math.max(...ys) > 1305.5)
      errs.push(`${sid}: box "${b.id}" (x ${Math.round(Math.min(...xs))}..${Math.round(Math.max(...xs))}, y ${Math.round(Math.min(...ys))}..${Math.round(Math.max(...ys))} after lift ${lift}) leaves the field x 40..1040, y 170..1305`);
  }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], b = B[j], ta = a.t || [0, dur], tb = b.t || [0, dur];
    if (allowed.has([a.id, b.id].sort().join("|")) || Math.min(ta[1], tb[1]) <= Math.max(ta[0], tb[0])) continue;
    const d = depth(a.P, b.P);
    if (d > 2) errs.push(`${sid}: boxes "${a.id}" and "${b.id}" overlap (by ${Math.round(d)} px) while both are on screen (move one, or list the pair in overlapOk if it is meant)`);
  }
}
// the kit's fixed CTA already does what the direction's CTA hits ask: list their ids in _cta.cjs for the coverage check
{
  const c = timing.scenes[timing.scenes.length - 1], f = path.join(SRC, "_cta.cjs"), hf = path.join(ROOT, "script/hits.json");
  if (!fs.existsSync(path.join(SRC, `${c.id}.cjs`)) && fs.existsSync(hf)) {
    const ids = JSON.parse(fs.readFileSync(hf, "utf8")).hits.filter((h) => h.t >= c.start - 0.001).map((h) => h.id), src = fs.readFileSync(f, "utf8");
    const out = src.replace(/\n\/\/ built by the kit: .*/g, "").trimEnd() + (ids.length ? `\n// built by the kit: ${ids.join(" ")}` : "") + "\n";
    if (out !== src) fs.writeFileSync(f, out);
  }
}
timing.scenes.forEach((t, i) => {
  const s = L.makeCues(words, { ...t });
  const own = path.join(SRC, `${t.id}.cjs`);
  const last = i === timing.scenes.length - 1;
  let src = own;
  if (!fs.existsSync(own)) src = last ? path.join(SRC, "_cta.cjs") : null;
  const o = src ? require(src)(L, s, reel) : (todo++, L.todoScene(s));
  const html = L.scene({ ...o, id: t.id, p: t.p, dur: t.dur, lift: o.lift || 0, svg: o.svg || "", html: o.html || "", anim: o.anim || "" });
  checkIds(t.id, html);
  checkBoxes(t.id, o, o.lift || 0, t.dur);
  if (/data-ground="(page|studio)"/.test(html) && o.capLight == null)
    errs.push(`${t.id}: has a light ground but no capLight. Return capLight: true (light for the whole scene) or [[t0, t1], ...] in scene seconds (from the ground switch to the scene's end), so the captions turn dark over it`);
  if (o.capLight) for (const [a, b] of (o.capLight === true ? [[0, t.dur]] : o.capLight)) capLight.push([Math.round((t.start + a) * 1000) / 1000, Math.round((t.start + Math.min(b, t.dur)) * 1000) / 1000]);
  fs.writeFileSync(path.join(OUT, `${t.id}.html`), html);
  console.log(`${t.id.padEnd(14)} ${String(t.dur).padStart(5)}s  ${src ? path.basename(src) : "TODO placeholder"}`);
});
if (todo) console.log(`\n${todo} scene(s) still TODO`);
// the storyboard's own grounds and shared svg defs (lib/board.cjs)
const SB = board.load(), GROUNDS = SB && SB.GROUNDS && SB.GROUNDS.length ? SB.GROUNDS : [{ from: 0, css: require("./lib/art.cjs").GROUND.dark() }];
if (SB) console.log(`storyboard     ${SB.FRAMES.length} frames, ${GROUNDS.length} ground(s)`);
else if (fs.existsSync(path.join(ROOT, "storyboard/make-storyboard.cjs"))) console.log(`! the scenes can't use the storyboard's drawing code yet: ${board.HOW}`);
GROUNDS.forEach((g, i) => { if (g.light) capLight.push([g.from, i < GROUNDS.length - 1 ? GROUNDS[i + 1].from : timing.total]); });
// the captions' ground theme: light spans, merged where scenes touch
{
  const merged = [];
  for (const s of capLight.sort((a, b) => a[0] - b[0])) { const l = merged[merged.length - 1]; if (l && s[0] <= l[1] + 0.02) l[1] = Math.max(l[1], s[1]); else merged.push([...s]); }
  fs.mkdirSync(path.join(ROOT, "assets/js"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "assets/js/caption-theme.js"), `window.__capTheme = { light: ${JSON.stringify(merged)} };\n`);
  if (merged.length) console.log(`captions       dark ink over ${merged.map((s) => s.join("-")).join(", ")} s (light grounds)`);
}
if (errs.length) {
  console.error(`\n✗ build checks failed:\n  ${errs.join("\n  ")}`);
  process.exit(1);
}

// bg: the storyboard's grounds, each fading in at its time
{
  const D = timing.total, ch = {
    html: GROUNDS.map((g, i) => `<div id="bg-gr${i}" style="position:absolute;left:0;top:0;width:1080px;height:1920px;background:${g.css.replace(/"/g, "'")}"></div>`).join("\n      "),
    anim: GROUNDS.map((g, i) => (i ? `      tl.fromTo("#bg-gr${i}", { opacity: 0 }, { opacity: 1, duration: ${g.fade == null ? 0.13 : Math.max(0.01, g.fade)}, ease: "none" }, ${g.from});` : "")).filter(Boolean).join("\n") + `\n      tl.set({}, {}, ${D});`,
  };
  fs.writeFileSync(path.join(ROOT, "compositions/bg.html"), `<template>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
  <style>
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter-var.woff2") format("woff2"); font-weight: 100 900; }
    #root { position: absolute; inset: 0; overflow: hidden; }
    #bg-paper { position: absolute; inset: 0; background: ${L.T.paper}; }
  </style>
  <div id="root" data-composition-id="bg" data-start="0" data-duration="${D}" data-width="1080" data-height="1920">
    <div id="bg-paper" class="clip" data-start="0" data-duration="${D}" data-track-index="0">
      ${SB && SB.DEFS ? board.assets(SB.DEFS) : ""}
      ${ch.html}
    </div>
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
${ch.anim}
      window.__timelines["bg"] = tl;
    })();
  </script>
</template>
`);
  console.log(`bg             ${D}s  grounds`);
}
