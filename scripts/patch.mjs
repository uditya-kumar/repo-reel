// Apply a batch of exact text replacements to project files in one call (the fix loop's edit tool).
// Usage: node patch.mjs <projectDir> [patchFile] [--dry] [--keep] [--verify [verify flags...]]
//   patchFile defaults to <projectDir>/.patch. Write it with the Write tool (no shell quoting, no JSON escaping):
//
//     @@ scripts/scenes/02-twist.cjs
//     <<<<<<< OLD
//     const S2 = { x: 780, y: 150, w: 260 };
//     =======
//     const S2 = { x: 700, y: 120, w: 360 };
//     >>>>>>> NEW
//     <<<<<<< OLD all
//     ease: "power2.inOut"
//     =======
//     ease: E.cam
//     >>>>>>> NEW
//     @@ scripts/scenes/05-l05.cjs
//     <<<<<<< OLD
//     ...
//
//   "@@ <path>" (relative to the project, or absolute) starts a file; every OLD/NEW block after it applies to that file.
//   OLD must match exactly once ("OLD all": every occurrence, at least one). A .json patch file is also accepted:
//   [{ "file": "...", "old": "...", "new": "...", "all": false }].
// All blocks are checked before anything is written: one missing or ambiguous OLD and no file changes (the error shows
// the closest line). Line endings follow each target file. The patch file is deleted after a clean apply (--keep keeps it).
// --verify runs verify.mjs on the project right after (default flags: --changed), so a fix and its re-check are one call.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { HERE, projectDir, fail, ok } from "./_common.mjs";

const argv = process.argv.slice(2);
const vi = argv.indexOf("--verify");
const own = vi >= 0 ? argv.slice(0, vi) : argv;
const verifyArgs = vi >= 0 ? argv.slice(vi + 1) : null;
const pos = own.filter((a) => !a.startsWith("--"));
const dir = projectDir(pos[0]);
const pf = path.resolve(dir, pos[1] || ".patch");
if (!fs.existsSync(pf)) fail(`no patch file at ${pf} (write it with the Write tool; format in patch.mjs's header)`);
const DRY = own.includes("--dry"), KEEP = own.includes("--keep");

// ---- parse ----
const raw = fs.readFileSync(pf, "utf8").replace(/\r\n/g, "\n");
let blocks = [];
if (/\.json$/i.test(pf)) {
  let J;
  try { J = JSON.parse(raw); } catch (e) { fail(`${pf}: bad JSON (${e.message})`); }
  if (!Array.isArray(J)) fail(`${pf}: expected an array of { file, old, new, all }`);
  blocks = J.map((b, i) => ({ file: b.file, old: String(b.old ?? ""), neu: String(b.new ?? ""), all: !!b.all, at: `item ${i + 1}` }));
} else {
  const L = raw.split("\n");
  let file = null;
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    const fm = l.match(/^@@\s+(.+?)\s*$/);
    if (fm) { file = fm[1]; continue; }
    const om = l.match(/^<{7} OLD(\s+all)?\s*$/);
    if (!om) {
      if (!l.trim() || /^\s*#/.test(l)) continue; // blank lines and # comments are fine outside blocks
      fail(`${pf}:${i + 1}: ${file === null ? 'text before the first "@@ <file>" line' : "unexpected line outside a block"}: ${l.slice(0, 80)}`);
      continue;
    }
    if (file === null) fail(`${pf}:${i + 1}: an OLD block before any "@@ <file>" line`);
    const start = i + 1;
    let mid = -1, end = -1;
    for (let j = start; j < L.length; j++) {
      if (mid < 0 && /^={7}\s*$/.test(L[j])) mid = j;
      else if (mid >= 0 && /^>{7} NEW\s*$/.test(L[j])) { end = j; break; }
    }
    if (mid < 0 || end < 0) fail(`${pf}:${i + 1}: block not closed (needs "=======" then ">>>>>>> NEW")`);
    blocks.push({ file, old: L.slice(start, mid).join("\n"), neu: L.slice(mid + 1, end).join("\n"), all: !!om[1], at: `${path.basename(pf)}:${i + 1}` });
    i = end;
  }
}
if (!blocks.length) fail(`${pf}: no blocks found`);

// ---- check every block before writing anything ----
const count = (s, sub) => { let n = 0, k = 0; while ((k = s.indexOf(sub, k)) >= 0) { n++; k += sub.length; } return n; };
const files = new Map(); // abs path -> { text, eol, n }
const problems = [];
for (const b of blocks) {
  if (!b.file) { problems.push(`${b.at}: no file`); continue; }
  const abs = path.resolve(dir, b.file);
  if (!files.has(abs)) {
    if (!fs.existsSync(abs)) { problems.push(`${b.at}: ${b.file} doesn't exist (create new files with the Write tool)`); continue; }
    const t = fs.readFileSync(abs, "utf8");
    files.set(abs, { rel: path.relative(dir, abs), eol: t.includes("\r\n") ? "\r\n" : "\n", text: t.replace(/\r\n/g, "\n"), n: 0 });
  }
  const F = files.get(abs);
  if (!b.old) { problems.push(`${b.at}: empty OLD in ${F.rel}`); continue; }
  const n = count(F.text, b.old);
  if (n === 1 || (b.all && n >= 1)) {
    F.text = b.all ? F.text.split(b.old).join(b.neu) : F.text.replace(b.old, () => b.neu);
    F.n += b.all ? n : 1;
    continue;
  }
  if (n > 1) { problems.push(`${b.at}: OLD matches ${n} times in ${F.rel}; add surrounding lines to make it unique, or use "OLD all"`); continue; }
  // not found: point at the closest line so the next try is right
  const first = b.old.split("\n").find((x) => x.trim()) || "";
  const want = first.trim(), lines = F.text.split("\n");
  let best = -1, bestScore = 0;
  const words = want.split(/\W+/).filter((w) => w.length > 2);
  lines.forEach((x, k) => { const s = words.filter((w) => x.includes(w)).length; if (s > bestScore) { bestScore = s; best = k; } });
  problems.push(`${b.at}: OLD not found in ${F.rel} (first line: ${want.slice(0, 90)})` +
    (best >= 0 ? `\n      closest: ${F.rel}:${best + 1}: ${lines[best].trim().slice(0, 140)}` : "") +
    `\n      (an earlier block in this patch may already have changed that text)`);
}
if (problems.length) fail(`patch not applied, nothing written (${problems.length} problem(s)):\n  ${problems.join("\n  ")}`);

// ---- write ----
for (const [abs, F] of files) {
  if (!DRY) fs.writeFileSync(abs, F.eol === "\n" ? F.text : F.text.replace(/\n/g, "\r\n"));
  console.log(`  ${DRY ? "would patch" : "patched"} ${F.rel}: ${F.n} replacement(s)`);
}
ok(`${blocks.length} block(s) in ${files.size} file(s)${DRY ? " (dry run, nothing written)" : ""}`);
if (!DRY && !KEEP) fs.rmSync(pf, { force: true });

if (verifyArgs && !DRY) {
  const va = verifyArgs.length ? verifyArgs : ["--changed"];
  console.log(`\n── verify ${va.join(" ")}`);
  const r = spawnSync(process.execPath, [path.join(HERE, "verify.mjs"), dir, ...va], { stdio: "inherit" });
  process.exit(r.status ?? 1);
}
