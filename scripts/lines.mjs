// Step 2. The given script -> script/lines.json, without the model retyping it.
// Usage: node lines.mjs <projectDir> <Script.txt> [--ids hook,twist,meet,...] [--split sentence|para]
// Drops [Hook]-style labels and blank lines, straightens curly quotes, and splits the text into one line per sentence
// (default) or per paragraph (--split para). --ids names the lines in order (short lowercase words: hook, twist, meet,
// ..., cta); without it the ids are hook, twist, meet, l04, l05, ..., cta. The count of --ids must match the count of
// lines (it prints the lines numbered so you can pick the ids and re-run). Also writes reel.json -> cta.keyword from
// the CTA line (Comment "KEYWORD" ...), so the CTA scene never has to parse it. Prints the result.
import fs from "node:fs";
import path from "node:path";
import { projectDir, rd, wr, ok, warn, fail } from "./_common.mjs";

const argv = process.argv.slice(2);
const dir = projectDir(argv[0]);
const src = argv[1] && !argv[1].startsWith("--") ? path.resolve(argv[1]) : null;
if (!src || !fs.existsSync(src)) fail(`script file not found: ${argv[1] || "(none)"}\n  usage: node lines.mjs <projectDir> <Script.txt> [--ids a,b,c] [--split sentence|para]`);
const opt = (k) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : null; };

const raw = fs.readFileSync(src, "utf8")
  .replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/\r/g, "")
  .replace(/^\s*\[[^\]]+\]\s*:?\s*/gm, "")            // [Hook] / [CTA]: labels at line start
  .replace(/^\s*(hook|twist|meet|how it works|extras|cta)\s*:\s*/gim, ""); // Hook: style labels
const paras = raw.split(/\n\s*\n|\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
const split = opt("--split") || "sentence";
// a sentence ends at . ! ? followed by a space and a capital / quote / digit; "$10,000." and "e.g." style stay whole
const sentences = (p) => p.match(/[^.!?]+(?:[.!?]+["')\]]?|$)(?=\s+["'(\[]?[A-Z0-9$]|\s*$)/g)?.map((s) => s.trim()).filter(Boolean) || [p];
const texts = split === "para" ? paras : paras.flatMap(sentences);
if (!texts.length) fail(`no text in ${src}`);

const n = texts.length;
let ids = opt("--ids") ? opt("--ids").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean) : null;
if (ids && ids.length !== n) {
  texts.forEach((t, i) => console.log(`  ${String(i + 1).padStart(2)}  ${t}`));
  fail(`--ids has ${ids.length} names for ${n} lines (listed above). Give exactly ${n}, or use --split para.`);
}
if (!ids) ids = texts.map((_, i) => (i === n - 1 && /comment|follow/i.test(texts[i]) ? "cta" : ["hook", "twist", "meet"][i] || `l${String(i + 1).padStart(2, "0")}`));
const dup = ids.find((x, i) => ids.indexOf(x) !== i);
if (dup) fail(`duplicate id "${dup}"`);
if (ids.some((x) => !/^[a-z][a-z0-9]*$/.test(x))) fail(`ids must be short lowercase words (a-z, 0-9): ${ids.join(",")}`);

const lines = texts.map((text, i) => ({ id: ids[i], text }));
wr(path.join(dir, "script/lines.json"), lines);
lines.forEach((l) => console.log(`  ${l.id.padEnd(8)} ${l.text}`));
ok(`script/lines.json: ${n} lines from ${path.basename(src)}`);

// CTA keyword -> reel.json (the CTA scene reads cta.keyword first)
const cta = [...lines].reverse().find((l) => /comment\s+"/i.test(l.text));
const rj = path.join(dir, "script/reel.json");
if (cta && fs.existsSync(rj)) {
  const kw = cta.text.match(/comment\s+"([^"]+)"/i)[1].toUpperCase();
  const R = rd(rj);
  R.cta = { ...(R.cta || {}), keyword: kw };
  wr(rj, R);
  ok(`reel.json cta.keyword: ${kw}`);
} else if (!cta) warn(`no Comment "KEYWORD" line found: set reel.json cta.keyword (or cta.mode "follow") yourself`);
