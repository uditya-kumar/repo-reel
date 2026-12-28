// The reel's cover (workflow/3-animate.md): thumbnail/template.txt -> thumbnail/thumbnail.html + thumbnail/preview.png
// Usage: node thumbnail.mjs <projectDir>
// Embeds every "@path" (a file of the project) in the template as a data URI, so the page opens and exports from disk,
// then draws it once in headless Chrome and saves the 1080x1920 PNG. Prints the template's own warnings (text too small).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SKILL, projectDir, ok, warn, fail } from "./_common.mjs";
import { browser } from "./_cdp.mjs";

const dir = projectDir(process.argv[2]), D = path.join(dir, "thumbnail"), tpl = path.join(D, "template.txt");
if (!fs.existsSync(tpl)) {
  fs.mkdirSync(D, { recursive: true });
  fs.copyFileSync(path.join(SKILL, "kit/thumbnail/template.txt"), tpl);
  fail(`thumbnail/template.txt was missing and is copied from the kit now: fill in T, IMG and hero(), then run this again`);
}
const TYPE = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", woff2: "font/woff2" };
const src = fs.readFileSync(tpl, "utf8");
if (/^\s*(lines|pill):.*TODO/m.test(src)) fail("thumbnail/template.txt still has the TODO text: fill in T, IMG and hero()");
const missing = [];
const html = src.replace(/"@([\w./ -]+\.(\w+))"/g, (all, f, ext) => {
  const file = path.join(dir, f), type = TYPE[ext.toLowerCase()];
  if (!type || !fs.existsSync(file)) { missing.push(f); return all; }
  let buf = fs.readFileSync(file);
  // an svg needs exactly one width and height, or canvas draws nothing (none) or the image never loads (two)
  if (ext === "svg") buf = Buffer.from(buf.toString("utf8").replace(/<svg[^>]*>/, (t) => {
    const v = (t.match(/viewBox="([^"]+)"/) || [])[1], at = (n) => parseFloat((t.match(new RegExp(` ${n}="([\\d.]+)`)) || [])[1]);
    const [w, h] = v ? v.trim().split(/[\s,]+/).slice(2).map(Number) : [at("width") || 100, at("height") || 100], k = 800 / Math.max(w, h);
    return t.replace(/\s(width|height)="[^"]*"/g, "").replace("<svg", `<svg width="${w * k}" height="${h * k}"${v ? "" : ` viewBox="0 0 ${w} ${h}"`}`);
  }));
  return `"data:${type};base64,${buf.toString("base64")}"`;
});
if (missing.length) fail(`thumbnail/template.txt names files that aren't in the project (or aren't png/jpg/webp/svg): ${missing.join(", ")}`);
const out = path.join(D, "thumbnail.html");
fs.writeFileSync(out, html);

const br = await browser();
let r;
try {
  await br.goto(pathToFileURL(out).href, 100);
  r = await br.eval(`async () => { if (!window.__ready) return { err: "the page's script didn't run (a syntax error in template.txt?)" };
    try { await window.__ready; } catch (e) { return { err: String(e.message || e) }; }
    return { png: document.getElementById("c").toDataURL("image/png"), warn: window.__warn }; }`);
} finally { await br.close(); }
if (r.err) fail(`thumbnail: ${r.err}`);
fs.writeFileSync(path.join(D, "preview.png"), Buffer.from(r.png.split(",")[1], "base64"));
r.warn.forEach((w) => warn(w));
ok(`${out}\n✓ ${path.join(D, "preview.png")} (1080x1920): Read it once`);
