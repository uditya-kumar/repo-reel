// Writes kit/API.md: a compact reference of every exported helper in kit/scripts/lib/reel-lib.cjs, every timeline
// helper available inside a scene's anim (HELPERS) and every drawn-app-UI piece in kit/scripts/lib/ui.cjs, built from
// the comments above each declaration. Read API.md while
// building scenes instead of the whole lib; open the lib or kit/examples/ only for the one piece you're reusing.
// Usage: node api.mjs [--check]   (--check exits 1 when API.md is out of date with the lib; setup.mjs runs it)
//        node api.mjs --show dropDust,kick,win [--src]   print just those entries (any section, with their option keys,
//        defaults and the ids they create); --src adds each one's source (up to 60 lines). One call instead of greps.
// Every entry lists `opts:` (the o.* keys its body reads, with the default when the code has one) so a scene can be
// written from API.md alone, without opening the lib.
// Run it after any change to the kit lib (SKILL.md rule 8).
import fs from "node:fs";
import path from "node:path";
import { SKILL, ok, fail } from "./_common.mjs";

const LIB = path.join(SKILL, "kit/scripts/lib/reel-lib.cjs"), OUT = path.join(SKILL, "kit/API.md");
const src = fs.readFileSync(LIB, "utf8").replace(/\r\n/g, "\n").split("\n");

// exported names (module.exports = { ... } plus any Object.assign(module.exports, { ... }))
const text = src.join("\n");
const exported = new Set();
for (const m of text.matchAll(/module\.exports(?:\s*=\s*|,\s*)\{([^}]*)\}/g)) m[1].split(/[\s,]+/).filter(Boolean).forEach((n) => exported.add(n));

const sig = (line) => {
  let m = line.match(/^function (\w+)\(([^)]*)\)/);
  if (m) return [m[1], m[2]];
  m = line.match(/^const (\w+) = (?:\(([^)]*)\)|(\w+)) =>/);
  if (m) return [m[1], m[2] != null ? m[2] : m[3]];
  m = line.match(/^const (\w+) =/);
  return m ? [m[1], null] : null;
};
// a "// ids: ... · starts: ..." line is kept apart (meta): the ids a builder creates and its state before any tween
const commentAbove = (i, indent = "") => {
  const out = [];
  for (let k = i - 1; k >= 0 && src[k].startsWith(indent + "//") && !/^\s*\/\/ -{3,}/.test(src[k]); k--) out.unshift(src[k].slice(indent.length + 2).trim());
  const meta = out.filter((l) => /^(ids|starts):/.test(l)), doc = out.filter((l) => !/^(ids|starts):/.test(l));
  return { doc: doc.join(" ").replace(/\s+/g, " "), meta: meta.join(" ").replace(/\s+/g, " ") };
};

// the source of one declaration: from its line to the next declaration at the same indent (or the end of its block)
const bodyAt = (lines, i, indent) => {
  const out = [lines[i]];
  for (let k = i + 1; k < lines.length && k < i + 400; k++) {
    const l = lines[k];
    if (l.startsWith(indent) && !l.startsWith(indent + " ") && !l.startsWith(indent + "\t") && /\S/.test(l.slice(indent.length, indent.length + 1))) {
      if (/^[)}\]]/.test(l.slice(indent.length))) out.push(l);
      break;
    }
    out.push(l);
  }
  return out;
};
// the o.* option keys a body reads, with a default when the code spells one out (o.k || d, o.k ?? d, o.k == null ? d : ...)
const optsOf = (body) => {
  const b = body.join("\n"), keys = new Map();
  for (const m of b.matchAll(/\bo\.(\w+)/g)) if (!keys.has(m[1])) keys.set(m[1], null);
  for (const [k] of keys) {
    const e = (r) => { const m = b.match(r); return m ? m[1].trim().slice(0, 24) : null; };
    const d = e(new RegExp(`\\bo\\.${k}\\s*(?:\\|\\||\\?\\?)\\s*([^,;)}\\]]+)`)) || e(new RegExp(`\\bo\\.${k}\\s*==\\s*null\\s*\\?\\s*([^:]+?)\\s*:`)) || e(new RegExp(`\\bo\\.${k}\\s*!=\\s*null\\s*\\?[^:]+:\\s*([^,;)}\\]]+)`));
    keys.set(k, d && d.split("(").length === d.split(")").length ? d : null);   // a cut-off expression is no default
  }
  return [...keys].map(([k, d]) => (d != null ? `${k}=${d}` : k)).join(", ");
};
const idsOf = (body) => [...new Set([...body.join("\n").matchAll(/(?:id="|#)\$\{id\}(-[\w-]+|\$\{[^}]+\})?/g)].map((m) => `#id${m[1] || ""}`))].slice(0, 12).join(" ");
const ALL = [];
// timeline internals that scenes never call directly, and the iso.js re-exports (described by hand below)
const INTERNAL = new Set(["q", "bz", "mfV"]);
const ISO = new Set(["T", "C", "S", "make", "tube", "arrow", "leader", "check"]);
const sections = [], seen = new Set();
let cur = { title: "Basics", items: [] };
sections.push(cur);
let inHelpers = false;
const helpers = [];
src.forEach((line, i) => {
  if (/^const HELPERS = `/.test(line)) { inHelpers = true; return; }
  if (inHelpers) {
    if (/^\s*};?`;\s*$/.test(line) || /`;\s*$/.test(line) && !/=>/.test(line)) { inHelpers = false; return; }
    const m = line.match(/^(\s+)const (\w+) = (?:\(([^)]*)\)|(\w+)) =>/);
    if (m && !INTERNAL.has(m[2])) {
      const name = m[2], params = m[3] != null ? m[3] : m[4];
      const body = bodyAt(src, i, m[1]);
      helpers.push({ name, params, ...commentAbove(i, m[1]), opts: optsOf(body), body });
    }
    return;
  }
  const h = line.match(/^\/\/ -{3,} (.+?) -{3,}\s*$/);
  if (h) { cur = { title: h[1], items: [] }; sections.push(cur); return; }
  const s = sig(line);
  if (!s || !exported.has(s[0]) || seen.has(s[0])) return;
  seen.add(s[0]);
  const body = bodyAt(src, i, "");
  cur.items.push({ name: s[0], params: s[1], ...commentAbove(i), opts: optsOf(body), ids: idsOf(body), body });
});

// the scene shell's CSS classes (from const CSS): selector + its /* comment */, so scenes can use them without opening the lib
const css = [];
let inCss = false;
for (const line of src) {
  if (/^const CSS = `/.test(line)) { inCss = true; continue; }
  if (!inCss) continue;
  if (/^`;/.test(line)) break;
  const m = line.match(/^\s*([.#][^{@]*?)\s*\{.*\}\s*(?:\/\*\s*(.*?)\s*\*\/)?\s*$/);
  if (m && /^\./.test(m[1]) && m[2]) css.push({ sel: m[1], doc: m[2] });   // undocumented rules are shell internals
}

// the drawn-app-UI modules (kit/scripts/lib/ui.cjs and the light replica kit light.cjs, DESIGN.md 5.9): their pieces
// are declared two spaces in, inside module.exports = (L) => { ... return { ... } }, each with a comment above
const modItems = (file) => {
  const UI = path.join(SKILL, "kit/scripts/lib", file);
  const uiItems = [];
  if (!fs.existsSync(UI)) return uiItems;
  const u = fs.readFileSync(UI, "utf8").replace(/\r\n/g, "\n").split("\n");
  const ret = u.join("\n").match(/\n  return \{([^}]*)\};/);
  const names = new Set(ret ? ret[1].split(/[\s,]+/).filter(Boolean) : []);
  const above = (i) => { const o = []; for (let k = i - 1; k >= 0 && /^  \/\//.test(u[k]) && !/^  \/\/ -{3,}/.test(u[k]); k--) o.unshift(u[k].slice(4).trim()); return o; };
  const done = new Set();
  u.forEach((line, i) => {
    const m = line.match(/^  (?:const (\w+) = (?:\(([^)]*)\)|(\w+)) =>|function (\w+)\(([^)]*)\))/) || line.match(/^  const (\w+) = /);
    if (!m) return;
    const name = m[1] || m[4], params = m[2] != null ? m[2] : m[3] != null ? m[3] : m[5] != null ? m[5] : null;
    if (!names.has(name) || done.has(name)) return;
    done.add(name);
    const o = above(i), meta = o.filter((l) => /^(ids|starts):/.test(l)), doc = o.filter((l) => !/^(ids|starts):/.test(l));
    const body = bodyAt(u, i, "  ");
    uiItems.push({ name, params, doc: doc.join(" ").replace(/\s+/g, " "), meta: meta.join(" ").replace(/\s+/g, " "), opts: optsOf(body), ids: idsOf(body), body, file });
  });
  for (const n of names) if (!done.has(n)) uiItems.push({ name: n, params: null, doc: "", meta: "" });
  return uiItems;
};
const uiItems = modItems("ui.cjs"), lightItems = modItems("light.cjs"), litItems = modItems("lit.cjs");

const fmt = (it) => `- \`${it.name}${it.params != null ? `(${it.params.replace(/\s+/g, " ")})` : ""}\`${it.doc ? ` ${it.doc}` : ""}` +
  (it.meta ? `\n  - ${it.meta}` : "") +
  (it.opts && /\bo\b/.test(it.params || "") ? `\n  - opts: ${it.opts}` : "");
const missing = [...exported].filter((n) => !seen.has(n) && !ISO.has(n)).sort();
const md = [
  "# Kit API (generated by scripts/api.mjs from kit/scripts/lib/reel-lib.cjs; don't edit by hand)",
  "",
  "Scene files: `module.exports = (L, s, reel) => ({ lift, svg, html, anim, over?, cam?, fade?, boxes?, overlapOk? })`.",
  "`s` = `{ id, p, n, line, start, dur, words, at(word, nth) }`; every cue time comes from `s.at()` (script/cues.md lists them).",
  "Prefix every id with `s.p`. `boxes: [{ id, r: [x, y, w, h], t?: [t0, t1] }]` (in .lift coords) are checked by build-scenes",
  "for overlaps and for leaving the grid field; duplicate ids fail the build. DESIGN.md says how things look, this file what exists.",
  "",
  "## Timeline helpers (inside a scene's `anim`, which runs with `tl`, `q`, `E`, `gsap` in scope)",
  "",
  ...helpers.map(fmt),
  "",
  ...sections.filter((s) => s.items.length).flatMap((s) => [`## ${s.title}`, "", ...s.items.map(fmt), ""]),
  ...(uiItems.length ? ["## Drawn app UI (kit/scripts/lib/ui.cjs: `const U = require(\"../lib/ui.cjs\")(L), C = U.C`; DESIGN.md 5.9, kit/InterfaceDesignGuideline.md)", "",
    "Every drawn app window shows real contents built from these (never placeholder blocks). `C` = the guideline's colour tokens.", "",
    ...uiItems.map(fmt), ""] : []),
  ...(lightItems.length ? ["## Light replica UI (kit/scripts/lib/light.cjs: `const F = require(\"../lib/light.cjs\")(L, { acc: \"#5a5cf0\" }), C = F.C`; DESIGN.md 5.9)", "",
    "The default for every custom app window: a close, simplified replica of the product's own UI in its light theme, with the cursor doing every click and drag. Pass the product's colours; `F.PAL` is the data palette (DESIGN.md 2).", "",
    ...lightItems.map(fmt), ""] : []),
  ...(litItems.length ? ["## Lit objects (kit/scripts/lib/lit.cjs: `const M = require(\"../lib/lit.cjs\")(L)`; DESIGN.md 5.10, 7 \"Lit motion\")", "",
    "Only for a reel whose direction brief says `Render tier: lit`. Hero objects lit by one upper-left key: materials, bevels, thickness, parts, contact by ground, the sheen, grounds and the one-lit-subject helpers. Builders return html for a scene's `html`; the anim builders (sheen, turn, growCyl, growBar, lampOn, dim, groundSwitch, touchAt ...) return timeline code strings to concatenate into `anim`.", "",
    ...litItems.map(fmt), ""] : []),
  "## CSS classes (the scene shell's stylesheet, usable in any scene's html)",
  "",
  ...css.map((c) => `- \`${c.sel}\`${c.doc ? ` ${c.doc}` : ""}`),
  "",
  "## From assets/js/iso.js (re-exported)",
  "",
  "- `T` the colour tokens (DESIGN.md 2): never hard-code a hex in a scene. `C`, `S` = cos 30 and sin 30.",
  "- `make(ox, oy)` the 30-degree projector: `{ P(x, y, z), poly, quad, line, box(x, y, z, w, d, h, { top, left, right, sw }), face, topFace, yFace, xFace, disc, knob }`. x runs down-right, y down-left, z up; the face functions give an SVG transform for drawing flat on a face.",
  "- `tube(d, { w, fill })` double-line cable; `arrow(x, y, len, angle, fill)` block arrow; `leader(points)` a static leader; `check(x, y, s, sw)` a check mark.",
  "",
  ...(missing.length ? ["## Also exported", "", missing.map((n) => `\`${n}\``).join(", "), ""] : []),
].join("\n");

// --show: just the named entries (one lookup call instead of grepping the lib)
const si = process.argv.indexOf("--show");
if (si > 0) {
  const want = String(process.argv[si + 1] || "").split(",").map((x) => x.trim()).filter(Boolean);
  const pool = [...helpers.map((h) => ({ ...h, where: "timeline helper (anim)" })),
    ...sections.flatMap((x) => x.items.map((it) => ({ ...it, where: `reel-lib.cjs · ${x.title}` }))),
    ...uiItems.map((it) => ({ ...it, where: "ui.cjs (U.)" })), ...lightItems.map((it) => ({ ...it, where: "light.cjs (F.)" })),
    ...litItems.map((it) => ({ ...it, where: "lit.cjs (M.)" }))];
  for (const w of want) {
    const hits = pool.filter((it) => it.name === w);
    const near = hits.length ? [] : pool.filter((it) => it.name.toLowerCase().includes(w.toLowerCase())).map((it) => it.name);
    if (!hits.length) { console.log(`✗ ${w}: not in the kit${near.length ? ` (did you mean: ${[...new Set(near)].slice(0, 8).join(", ")})` : ""}\n`); continue; }
    for (const it of hits) {
      console.log(`[${it.where}]\n${fmt(it)}${it.ids && !it.meta ? `\n  - ids it writes: ${it.ids}` : ""}`);
      if (process.argv.includes("--src")) console.log("```js\n" + it.body.slice(0, 60).join("\n") + (it.body.length > 60 ? "\n// ...(" + (it.body.length - 60) + " more lines)" : "") + "\n```");
      console.log("");
    }
  }
  process.exit(0);
}
if (process.argv.includes("--check")) {
  const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8").replace(/\r\n/g, "\n") : "";
  if (now !== md) fail(`kit/API.md is out of date with the kit lib. Run: node "${path.join(SKILL, "scripts/api.mjs")}"`);
  ok("kit/API.md matches the kit lib");
} else {
  fs.writeFileSync(OUT, md);
  ok(`kit/API.md: ${helpers.length} timeline helpers, ${seen.size} lib exports, ${uiItems.length} ui pieces, ${lightItems.length} light pieces, ${litItems.length} lit pieces (${md.split("\n").length} lines)`);
}
