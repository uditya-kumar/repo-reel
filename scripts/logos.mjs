// Step 4.3 in one command: brand logos and UI icons from thesvg's CDN into the project, stored locally (nothing loads
// from a CDN at render time), with ink copies for one-colour marks and each logo's colours printed.
// Usage: node logos.mjs <projectDir> <spec> [<spec> ...] [--ui palette,folder,search] [--ink #ECEBE6]
//   spec = [name=]slug[:variant]     e.g.  vscode=visual-studio-code  zed  zed:light  rust:mono  openvsx:mono
//   -> assets/logos/<name>.svg (name defaults to the slug, plus -<variant> when the variant isn't "default")
//   A variant that 404s falls back to the others (default, mono, light, dark) and says which it used.
//   One-colour marks (currentColor, or a single fill) also get <name>-ink.svg in --ink (the reel's ink, #ECEBE6),
//   so they read on the dark page. --ui fetches thesvg UI icons (outline look) into assets/icons/<slug>.svg.
//   The repo's own icon (assets/shots/_src-icon.png from capture.mjs) is copied to assets/logos/<repo>-icon.png.
// Slugs: thesvg's (the MCP's search_icons finds one when a guess 404s; most are the brand name in kebab case).
// Prints one row per file: what it is, its colours (most used first), and anything that failed. Never fails the run
// for one missing logo: leave it out or draw it.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { projectDir, rd, ok, warn } from "./_common.mjs";

const argv = process.argv.slice(2);
const dir = projectDir(argv[0]);
const opt = (k) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : null; };
const skip = new Set(["--ui", "--ink"].map((k) => argv.indexOf(k) + 1).filter((i) => i > 0));
const specs = argv.slice(1).filter((a, i) => !a.startsWith("--") && !skip.has(i + 1));
const INK = opt("--ink") || "#ECEBE6";
const CDN = ["https://cdn.jsdelivr.net/gh/glincker/thesvg@v0.6.0/public/icons", "https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons"];
const LOGOS = path.join(dir, "assets/logos"), ICONS = path.join(dir, "assets/icons");
fs.mkdirSync(LOGOS, { recursive: true });

const get = async (url) => { try { const r = await fetch(url); if (!r.ok) return null; const t = await r.text(); return /<svg[\s>]/i.test(t) ? t : null; } catch { return null; } };
// the colours an svg paints with, most used first (none / transparent / url() skipped; currentColor kept)
const colours = (svg) => {
  const n = new Map();
  for (const m of svg.matchAll(/(?:fill|stroke|stop-color)\s*[:=]\s*"?\s*(#[0-9a-f]{3,8}|currentColor|rgb[a]?\([^)]*\)|[a-z]+)\b/gi)) {
    let c = m[1].toLowerCase();
    // #fff / #ffff / #ffffffff -> #ffffff (alpha dropped), so one white isn't counted as two colours
    if (/^#[0-9a-f]{3,4}$/.test(c)) c = "#" + [...c.slice(1, 4)].map((x) => x + x).join("");
    if (/^#[0-9a-f]{8}$/.test(c)) c = c.slice(0, 7);
    if (["none", "transparent", "inherit", "url"].includes(c)) continue;
    n.set(c, (n.get(c) || 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1]).map(([c]) => c);
};
// recolour a one-colour mark to the ink
const inked = (svg, cols) => {
  let s = svg.replace(/currentColor/g, INK);
  // every hex literal that normalises to the mark's colour (#fff, #ffff and #ffffff are all white), and named colours
  const nz = (h) => { h = h.toLowerCase(); if (/^#[0-9a-f]{3,4}$/.test(h)) h = "#" + [...h.slice(1, 4)].map((x) => x + x).join(""); return h.slice(0, 7); };
  s = s.replace(/#[0-9a-f]{3,8}\b/gi, (h) => (cols.includes(nz(h)) ? INK : h));
  for (const c of cols) if (/^[a-z]+$/.test(c) && c !== "currentcolor") s = s.replace(new RegExp(`(["\\s:])${c}\\b`, "gi"), `$1${INK}`);
  if (!/<svg[^>]*\sfill=/.test(s)) s = s.replace(/<svg\b/, `<svg fill="${INK}"`);
  return s;
};

const rows = [], fails = [];
for (const spec of specs) {
  const m = spec.match(/^(?:([\w.-]+)=)?([\w.-]+)(?::([\w-]+))?$/);
  if (!m) { fails.push(`${spec}: not name=slug:variant`); continue; }
  const slug = m[2], want = m[3] || "default", name = m[1] || (want === "default" ? slug : `${slug}-${want}`);
  let svg = null, used = null;
  for (const v of [want, ...["default", "mono", "light", "dark"].filter((x) => x !== want)]) {
    for (const base of CDN) { svg = await get(`${base}/${slug}/${v}.svg`); if (svg) break; }
    if (svg) { used = v; break; }
  }
  if (!svg) { fails.push(`${spec}: not on thesvg (tried default, mono, light, dark); find the slug with the thesvg MCP search_icons, or leave it out`); continue; }
  const out = path.join(LOGOS, `${name}.svg`);
  fs.writeFileSync(out, svg);
  const cols = colours(svg);
  rows.push([path.relative(dir, out), used === want ? used : `${used} (asked ${want})`, cols.slice(0, 4).join(" ") || "(no fill: black)"]);
  // ink copy only for a mark with no colour of its own: currentColor, no fill (black) or one black / white / grey
  const neutral = (c) => c === "currentcolor" || c === "black" || c === "white" || (/^#[0-9a-f]{6}$/.test(c) && (() => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) < 24; })());
  const one = cols.length <= 1 && cols.every(neutral);
  if (one) {
    const ink = path.join(LOGOS, `${name.replace(/-mono$/, "")}-ink.svg`);
    fs.writeFileSync(ink, inked(svg, cols));
    rows.push([path.relative(dir, ink), "ink copy", INK]);
  }
}

const ui = opt("--ui") ? opt("--ui").split(",").map((x) => x.trim()).filter(Boolean) : [];
if (ui.length) fs.mkdirSync(ICONS, { recursive: true });
for (const slug of ui) {
  const svg = await get(`https://thesvg.org/ui/${slug}/outline.svg`);
  if (!svg) { fails.push(`ui ${slug}: not found (thesvg UI icons, outline look)`); continue; }
  const out = path.join(ICONS, `${slug}.svg`);
  fs.writeFileSync(out, svg);
  rows.push([path.relative(dir, out), "ui outline", colours(svg).slice(0, 2).join(" ") || "currentColor"]);
}

// the repo's own icon from capture.mjs, with its dominant saturated colour (the identity colour candidate)
const icon = path.join(dir, "assets/shots/_src-icon.png");
if (fs.existsSync(icon)) {
  const reel = fs.existsSync(path.join(dir, "script/reel.json")) ? rd(path.join(dir, "script/reel.json")) : {};
  const out = path.join(LOGOS, `${(reel.repo || "product").toLowerCase()}-icon.png`);
  fs.copyFileSync(icon, out);
  rows.push([path.relative(dir, out), "repo icon", dominant(out) || "?"]);
}

// most frequent saturated colour of a raster (24 x 24 rgba, transparent / near-grey pixels skipped)
function dominant(file) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "scale=64:64:flags=neighbor,format=rgba", "-f", "rawvideo", "-"], { maxBuffer: 1 << 22 });
  const buf = r.stdout || Buffer.alloc(0);
  const n = new Map();
  for (let i = 0; i + 3 < buf.length; i += 4) {
    const [R, G, B, A] = [buf[i], buf[i + 1], buf[i + 2], buf[i + 3]];
    if (A < 200 || Math.max(R, G, B) - Math.min(R, G, B) < 40) continue;
    const key = [R, G, B].map((v) => v >> 4).join(",");          // 16-level buckets, then the real mean of the winner
    const e = n.get(key) || { c: 0, s: [0, 0, 0] };
    e.c++; e.s[0] += R; e.s[1] += G; e.s[2] += B; n.set(key, e);
  }
  const top = [...n.values()].sort((a, b) => b.c - a.c)[0];
  return top ? "#" + top.s.map((v) => Math.round(v / top.c).toString(16).padStart(2, "0")).join("").toUpperCase() + " (dominant)" : null;
}

console.log("\n| file | variant | colours |\n|---|---|---|");
for (const [f, v, c] of rows) console.log(`| ${f.replace(/\\/g, "/")} | ${v} | ${c} |`);
for (const f of fails) warn(f);
ok(`${rows.length} file(s)${fails.length ? `, ${fails.length} missing` : ""}`);
