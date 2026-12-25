// The storyboard's own drawing code, for the scenes (WORKFLOW.md 6.0). Never copy or redraw a storyboard piece in a
// scene: take it from here, so the reel's frames are the storyboard's frames, and only write the motion between them.
//   const B = require("../lib/board.cjs")(s), { SB, Y } = B;
//   SB = what storyboard/make-storyboard.cjs exports: its pieces, plus
//        FRAMES   [{ t, html }]  every key frame, t in reel seconds; html = all that is drawn above the ground (caption
//                                included, pink notes left out). Read by scripts/compare.mjs.
//        GROUNDS  [{ from, css, fade?, light? }]  optional backgrounds (a CSS background value) by reel second; without
//                                it the ground is the kit's grid. light: true turns the captions dark over that ground.
//        DEFS     optional: the <svg><defs>... every frame shares; build-scenes.cjs puts it in the reel once (bg.html)
//        CSS      optional: page styles the frames inherit or use, scoped to .sb (".sb{font:16px/1.5 Inter}")
// All ids and selectors here are written without the scene prefix (B adds it); all times are REEL seconds.
const fs = require("fs"), path = require("path");
const L = require("./reel-lib.cjs");
const FILE = path.join(__dirname, "../../storyboard/make-storyboard.cjs");

function load() {
  if (!fs.existsSync(FILE)) return null;
  // decided from the text, so a generator that isn't an importable module yet is never run (it would rewrite its page)
  const src = fs.readFileSync(FILE, "utf8");
  if (!/module\.exports/.test(src) || !/\bFRAMES\b/.test(src) || !/require\.main\s*===\s*module/.test(src)) return null;
  const SB = require("../../storyboard/make-storyboard.cjs");   // literal path: verify --changed follows it
  if (!Array.isArray(SB.FRAMES) || !SB.FRAMES.length || SB.FRAMES.some((f) => typeof f.t !== "number" || typeof f.html !== "string"))
    throw new Error("storyboard/make-storyboard.cjs: FRAMES must be [{ t: <reel seconds>, html }] with at least one frame");
  return SB;
}
const HOW = "storyboard/make-storyboard.cjs must export its drawing code: module.exports = { ...pieces, FRAMES, GROUNDS, DEFS }, " +
  "and write its page only under if (require.main === module) { ... } (WORKFLOW.md 5, step 2)";

// frames are drawn with content-box sizing (the storyboard page's), the kit's own windows and plates with border-box
const css = (SB) => `.sb,.sb *{box-sizing:content-box}.sb .win,.sb .plate{box-sizing:border-box}.sb{position:absolute;left:0;top:0;width:1080px;height:1920px;font-family:Inter,sans-serif;color:${L.T.ink}}${SB.CSS || ""}`;
const assets = (html) => html.replace(/\.\.\/assets\//g, "assets/");

const RESERVED = ["stage", "cam", "lift", "art", "over"];   // ids the scene shell already uses

function board(s) {
  const SB = load();
  if (!SB) throw new Error(HOW);
  const p = s.p, j = JSON.stringify, lines = [];
  const id = (x) => { if (RESERVED.includes(x)) throw new Error(`${s.id}: layer id "${x}" is the scene shell's own; pick another name`); return `${p}-${x}`; };
  const q = (sel) => j(/^[#.]/.test(sel) ? sel : `#${p}-${sel}`);   // "box", "box rect" (inside it), or a raw #id / .class
  const t = (x) => +Math.max(0, x - s.start).toFixed(3);
  const B = {
    SB,
    // a full-frame layer round any storyboard markup: what moves together goes in one layer. o.hidden: starts hidden
    // (show it with on()); o.css: extra style
    Y: (name, inner, o = {}) => `<div id="${id(name)}" style="position:absolute;left:0;top:0;width:1080px;height:1920px;${o.hidden ? "visibility:hidden;opacity:0;" : ""}${o.css || ""}">${inner}</div>`,
    // ids for parts of a piece: one() the first <el>, tag() every <el> (name0, name1, ...)
    one: (html, el, name) => html.replace(new RegExp(`<${el}(?=[\\s>])`), `<${el} id="${id(name)}"`),
    tag: (html, el, name) => { let i = 0; return html.replace(new RegExp(`<${el}(?=[\\s>])`, "g"), () => `<${el} id="${id(name + i++)}"`); },
    // timeline: set (start state), at (tl.set), on / off (show / hide), ft (fromTo), raw (any tl line; local times)
    set: (sel, v) => { lines.push(`gsap.set(${q(sel)}, ${j(v)});`); return B; },
    at: (sel, v, at) => { lines.push(`tl.set(${q(sel)}, ${j(v)}, ${t(at)});`); return B; },
    on: (sel, at) => B.at(sel, { autoAlpha: 1 }, at),
    off: (sel, at) => B.at(sel, { autoAlpha: 0 }, at),
    ft: (sel, from, to, at, dur, ease = "power3.out") => { lines.push(`tl.fromTo(${q(sel)}, ${j(from)}, ${j({ ...to, duration: +dur.toFixed(3), ease, immediateRender: false })}, ${t(at)});`); return B; },
    count: (sel, from, to, at, dur, suffix = "") => { lines.push(`{ const o = { v: ${from} }, el = document.querySelector(${q(sel)}); tl.fromTo(o, { v: ${from} }, { v: ${to}, duration: ${dur}, ease: "none", immediateRender: false, onUpdate: () => { el.textContent = Math.round(o.v) + ${j(suffix)}; } }, ${t(at)}); }`); return B; },
    raw: (x) => { lines.push(x); return B; },
    t,   // reel seconds -> this scene's seconds, for raw()
    // the scene's return value. o: extra keys (cam, over, capLight, boxes ...); the camera stays still unless o.cam says so
    done: (html, o = {}) => {
      if (/\svisibility="visible"/.test(html)) throw new Error(`${s.id}: visibility="visible" on an element shows through a hidden layer (and the check doesn't see it): use display instead`);
      const anim = []; for (let i = 0; i < lines.length; i += 4) anim.push("      " + lines.slice(i, i + 4).join(" "));   // packed: long scenes trip composition_file_too_large
      const body = `<div class="sb" data-layout-allow-overlap data-layout-allow-overflow>${assets(html)}</div>`
        .replace(/<(div|img|span)(?![^>]*data-layout-allow-overlap)(?=[\s>])/g, "<$1 data-layout-allow-overlap");
      return { cam: { s: 1, x: 0, y: 0 }, fade: false, ...o, html: `<style>${css(SB)}</style>${body}`, anim: "\n" + anim.join("\n") };
    },
  };
  return B;
}
board.load = load; board.css = css; board.assets = assets; board.HOW = HOW;
module.exports = board;
