// Writes kit/API.md: every drawing piece (art.cjs), timeline helper (HELPERS in reel-lib.cjs), lib export, light UI
// piece and lit object with its signature, built from the comments above each declaration. Read API.md instead of the
// libs; open a lib only for the one piece you're reusing.
// Usage: node api.mjs [--check]   (--check exits 1 when API.md is out of date with the lib; setup.mjs runs it)
//        node api.mjs --show dropDust,kick,win [--src]   print just those entries (any section, with their option keys,
//        defaults and the ids they create), and pieces of references/ (showpieces, the example); --src adds each one's source (up to 60 lines). One call instead of greps.
// Every entry lists `opts:` (the o.* keys its body reads, with the default when the code has one) so a scene can be
// written from API.md alone, without opening the lib.
// Run it after any change to the kit lib (SKILL.md).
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
// timeline internals that scenes never call directly
const INTERNAL = new Set(["q", "bz", "mfV"]);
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

// the other libs: art.cjs declares its pieces at the top level; light.cjs and lit.cjs two spaces in, inside
// module.exports = (L) => { ... return { ... } }; each with a comment above
const modItems = (file, ind = "  ") => {
  const UI = path.join(SKILL, "kit/scripts/lib", file);
  const uiItems = [];
  if (!fs.existsSync(UI)) return uiItems;
  const u = fs.readFileSync(UI, "utf8").replace(/\r\n/g, "\n").split("\n");
  const ret = u.join("\n").match(ind ? /\n  return \{([^}]*)\};/ : /module\.exports = \{([^}]*)\};/);
  const names = new Set(ret ? ret[1].split(/[\s,]+/).filter(Boolean) : []);
  const above = (i) => { const o = []; for (let k = i - 1; k >= 0 && u[k].startsWith(ind + "//") && !/^\s*\/\/ -{3,}/.test(u[k]); k--) o.unshift(u[k].slice(ind.length + 2).trim()); return o; };
  const done = new Set();
  u.forEach((line, i) => {
    if (!line.startsWith(ind) || /^\s/.test(line.slice(ind.length))) return;
    line = line.slice(ind.length);
    const m = line.match(/^(?:const (\w+) = (?:\(([^)]*)\)|(\w+)) =>|function (\w+)\(([^)]*)\))/) || line.match(/^const (\w+) = /);
    if (!m) return;
    const name = m[1] || m[4], params = m[2] != null ? m[2] : m[3] != null ? m[3] : m[5] != null ? m[5] : null;
    if (!names.has(name) || done.has(name)) return;
    done.add(name);
    const o = above(i), meta = o.filter((l) => /^(ids|starts):/.test(l)), doc = o.filter((l) => !/^(ids|starts):/.test(l));
    const body = bodyAt(u, i, ind);
    uiItems.push({ name, params, doc: doc.join(" ").replace(/\s+/g, " "), meta: meta.join(" ").replace(/\s+/g, " "), opts: optsOf(body), ids: idsOf(body), body, file });
  });
  for (const n of names) if (!done.has(n)) uiItems.push({ name: n, params: null, doc: "", meta: "" });
  return uiItems;
};
const artItems = modItems("art.cjs", ""), lightItems = modItems("light.cjs"), litItems = modItems("lit.cjs");

const fmt = (it) => `- \`${it.name}${it.params != null ? `(${it.params.replace(/\s+/g, " ")})` : ""}\`${it.doc ? ` ${it.doc}` : ""}` +
  (it.meta ? `\n  - ${it.meta}` : "") +
  (it.opts && /\bo\b/.test(it.params || "") ? `\n  - opts: ${it.opts}` : "");
const missing = [...exported].filter((n) => !seen.has(n)).sort();
const md = [
  "# Kit API (generated by scripts/api.mjs from kit/scripts/lib; don't edit by hand)",
  "",
  "What exists, one line each. DESIGN.md says how things look; the scene writer (`B.ft`, `B.run`, `B.drop`, `B.morph` ...) is in workflow/3-animate.md.",
  "",
  "## Drawing pieces (kit/scripts/lib/art.cjs; in make-storyboard.cjs as `B.<name>`, in a scene as `SB.<name>`)",
  "",
  "Plain html / svg strings in reel px (1080 x 1920), no ids, no motion.",
  "",
  ...artItems.map(fmt),
  "",
  "## Timeline helpers (`B.run(\"enter\", \"layer\", reelSecond, { ... })`, or in `B.raw()` with scene seconds, where `tl`, `q`, `E`, `gsap` are in scope)",
  "",
  ...helpers.map(fmt),
  "",
  ...sections.filter((s) => s.items.length).flatMap((s) => [`## ${s.title}`, "", ...s.items.map(fmt), ""]),
  ...(lightItems.length ? ["## Light replica UI (kit/scripts/lib/light.cjs: `const F = require(\"../lib/light.cjs\")(L, { acc: \"#5a5cf0\" }), C = F.C`; DESIGN.md 5.9)", "",
    "The default for every custom app window: a close, simplified replica of the product's own UI in its light theme, with the cursor doing every click and drag. Pass the product's colours; `F.PAL` is the data palette (DESIGN.md 2).", "",
    ...lightItems.map(fmt), ""] : []),
  ...(litItems.length ? ["## Lit objects (kit/scripts/lib/lit.cjs: `const M = require(\"../lib/lit.cjs\")(L)`; DESIGN.md 5.10, 7 \"Lit motion\")", "",
    "Animated by id, for a scene; art.cjs has the plain drawings. Hero objects lit by one upper-left key: materials, bevels, thickness, parts, contact by ground, the sheen, grounds and the one-lit-subject helpers. Builders return html for a scene's `html`; the anim builders (sheen, turn, growCyl, growBar, lampOn, dim, groundSwitch, touchAt ...) return timeline code strings to concatenate into `anim`.", "",
    ...litItems.map(fmt), ""] : []),
  "## CSS classes (the scene shell's stylesheet, usable in any scene's html)",
  "",
  ...css.map((c) => `- \`${c.sel}\`${c.doc ? ` ${c.doc}` : ""}`),
  "",
  ...(missing.length ? ["## Also exported", "", missing.map((n) => `\`${n}\``).join(", "), ""] : []),
].join("\n");

// the showpieces and the worked example in references/: every top-level const / function, found by name
function refItems() {
  const out = [], walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const f = path.join(d, e.name);
    if (e.isDirectory()) return walk(f);
    if (!/\.(cjs|js)$/.test(e.name)) return;
    const u = fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n").split("\n");
    u.forEach((line, i) => { const s = sig(line); if (!s || /require\(/.test(line)) return; const o = [];
      for (let k = i - 1; k >= 0 && /^\/\/ (?!-{3,})/.test(u[k]); k--) o.unshift(u[k].slice(3).trim());
      const body = bodyAt(u, i, ""); out.push({ name: s[0], params: s[1], doc: o.join(" "), meta: "", opts: optsOf(body), body, where: path.relative(SKILL, f).replace(/\\/g, "/") }); });
  });
  if (fs.existsSync(path.join(SKILL, "references"))) walk(path.join(SKILL, "references"));
  return out;
}

// --show: just the named entries (one lookup call instead of grepping the lib)
const si = process.argv.indexOf("--show");
if (si > 0) {
  const want = String(process.argv[si + 1] || "").split(",").map((x) => x.trim()).filter(Boolean);
  const pool = [...helpers.map((h) => ({ ...h, where: "timeline helper (anim)" })),
    ...sections.flatMap((x) => x.items.map((it) => ({ ...it, where: `reel-lib.cjs · ${x.title}` }))),
    ...artItems.map((it) => ({ ...it, where: "art.cjs (B. / SB.)" })), ...lightItems.map((it) => ({ ...it, where: "light.cjs (F.)" })),
    ...litItems.map((it) => ({ ...it, where: "lit.cjs (M.)" })), ...refItems()];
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
  ok(`kit/API.md: ${helpers.length} timeline helpers, ${seen.size} lib exports, ${artItems.length} drawing pieces, ${lightItems.length} light pieces, ${litItems.length} lit pieces (${md.split("\n").length} lines)`);
}
