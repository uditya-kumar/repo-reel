// The storyboard's own drawing code, for the scenes (workflow/3-animate.md). Never copy or redraw a storyboard piece in a
// scene: take it from here, so the reel's frames are the storyboard's frames, and only write the motion between them.
//   const B = require("../lib/board.cjs")(s), { SB, Y } = B;
//   SB = what storyboard/make-storyboard.cjs exports: its pieces (and the kit's, art.cjs), plus
//        FRAMES   [{ t, html }]  every key frame, t in reel seconds; html = all that is drawn above the ground (caption
//                                included, pink notes left out). Read by scripts/compare.mjs.
//        GROUNDS  [{ from, css, fade?, light? }]  the backgrounds (a CSS background value) by reel second. light: true turns the captions dark over that ground.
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
  if (Array.isArray(SB.FRAMES) && !SB.FRAMES.length) return null;   // the starter: nothing drawn yet
  if (!Array.isArray(SB.FRAMES) || SB.FRAMES.some((f) => typeof f.t !== "number" || typeof f.html !== "string"))
    throw new Error("storyboard/make-storyboard.cjs: FRAMES must be [{ t: <reel seconds>, html }] with at least one frame");
  return SB;
}
const HOW = "storyboard/make-storyboard.cjs must export its drawing code: module.exports = { ...pieces, FRAMES, GROUNDS, DEFS }, " +
  "and write its page only under if (require.main === module) { ... } (workflow/2-storyboard.md)";

// frames are drawn with content-box sizing (the storyboard page's), the kit's own .win and CTA with border-box
const css = (SB) => `.sb,.sb *{box-sizing:content-box}.sb .win,.sb .cta-art *{box-sizing:border-box}.sb{position:absolute;left:0;top:0;width:1080px;height:1920px;font-family:Inter,sans-serif;color:${L.T.ink}}${SB.CSS || ""}`;
const assets = (html) => html.replace(/\.\.\/assets\//g, "assets/");

const RESERVED = ["stage", "cam", "lift", "art", "over"];   // ids the scene shell already uses

function board(s) {
  const own = load();
  if (!own) throw new Error(HOW);
  const SB = { ...require("./art.cjs"), ...own };   // the kit's drawing pieces (box, svg, dust ...) and the storyboard's own
  const p = s.p, j = JSON.stringify, lines = [];
  const id = (x) => { if (RESERVED.includes(x)) throw new Error(`${s.id}: layer id "${x}" is the scene shell's own; pick another name`); return `${p}-${x}`; };
  const q = (sel) => j(/^[#.]/.test(sel) ? sel : `#${p}-${sel}`);   // "box", "box rect" (inside it), or a raw #id / .class
  const t = (x) => +Math.max(0, x - s.start).toFixed(3);
  const show = (sel, at) => lines.push(`tl.set(${q(sel)}, { visibility: "inherit" }, ${t(at)});`);
  const B = {
    SB, p,   // p = the scene's id prefix, for a kit piece that takes an id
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
    // a kit timeline helper (API.md "Timeline helpers") on a layer or part: run("enter", "win", 4.2, { y: 30 }). It also
    // shows a hidden layer. Without sel it moves the whole scene: run("whipOut", null, 8.0)
    run: (name, sel, at, o) => { if (sel) show(sel, at); lines.push(`${name}(${sel ? q(sel) : j(p)}, ${t(at)}${o === undefined ? "" : ", " + j(o)});`); return B; },
    // a drop with dust and no bounce (DESIGN.md 7): the layer falls dy px and touches down at tc on its base [cx, y];
    // dust = the layer holding SB's dust() (or null). o = { dy (240), sq (0.02), kick (px: medium 2, heavy 4-6), hold (0.08) }
    drop: (sel, dust, tc, [cx, y], o = {}) => {
      const dy = o.dy || 240, tf = Math.sqrt((2 * dy) / 6000), sq = o.sq == null ? 0.02 : o.sq, org = { transformOrigin: `${cx}px ${y}px` };
      B.set(sel, { ...org, y: -dy }).on(sel, tc - tf).ft(sel, { y: -dy }, { y: 0 }, tc - tf, tf, "power1.in").ft(sel, { scaleY: 1 - sq }, { scaleY: 1 }, tc, 0.25);
      if (dust) B.set(dust, org).on(dust, tc).ft(dust, { scale: 1, y: 0, opacity: 1 }, { scale: 1.14, y: -20, opacity: 0 }, tc + (o.hold == null ? 0.08 : o.hold), 0.45, "power1.out");
      if (o.kick) lines.push(`kick(${j(p)}, ${t(tc)}, ${o.kick});`);
      return B;
    },
    // one svg piece drawn two ways, tweened from the first drawing to the second (a frame that snaps to a new rect, a
    // chart that regrows): sel = the layer holding it, a / b = the piece's markup from the same function
    morph: (sel, a, b, at, dur, ease = "power3.out") => {
      const parts = (h) => [...h.matchAll(/<(rect|path|circle|ellipse|line|polygon|polyline)\b([^>]*)>/g)].map((m) => [m[1], Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]))]);
      const A = parts(a), Z = parts(b), n = {};
      if (!A.length || A.map((x) => x[0]).join() !== Z.map((x) => x[0]).join()) throw new Error(`${s.id}: morph("${sel}") needs two drawings with the same svg elements in the same order`);
      A.forEach(([el, u], i) => {
        const v = Z[i][1], k = Object.keys(v).filter((x) => u[x] !== v[x] && x !== "id" && x !== "style"), pick = (o) => Object.fromEntries(k.map((x) => [x, o[x]])), nth = n[el] = (n[el] || 0) + 1;
        if (k.length) lines.push(`tl.fromTo(document.querySelectorAll(${q(sel + " " + el)})[${nth - 1}], { attr: ${j(pick(u))} }, { attr: ${j(pick(v))}, duration: ${+dur.toFixed(3)}, ease: ${j(ease)}, immediateRender: false }, ${t(at)});`);
      });
      return B;
    },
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
