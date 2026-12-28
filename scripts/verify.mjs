// Build scenes, run the strict check, and snapshot scenes for review against DESIGN.md.
// Usage: node verify.mjs <projectDir> [--changed] [--dense] [--cuts] [--still] [--review] [--scenes 05,11] [--small] [--infos] [--allow-sparse-open]
// With no snapshot flag it is build + check + frame-0 only (the fast loop when a fix only needs the check to pass;
// --no-snap is still accepted and means the same).
// --changed (the fix loop's re-check): snapshots only the scenes whose source changed since their last sheet: the
// scene file, every project module it requires (storyboard/make-storyboard.cjs, scripts/lib/*.cjs ...), the assets they name
// and timing.json are hashed (snaps/.verify-state.json). Implies --dense --small (add --cuts for their cuts). When
// nothing changed it says so and takes no snapshots.
// --small: smaller contact-sheet tiles (240 x 427 instead of 360 x 640) for re-checks after a fix.
// With --changed or --scenes every sheet of the round is also stacked into ONE image, snaps/round.jpg (round-2.jpg
// ... when it would be too tall): read that one image per round, not each sheet.
// Blocking problems are collected and reported together, not one stage at a time: direction coverage, the check's
// errors and warnings and the frame-0 check all run, then verify fails once with the whole list (snapshots run only
// when all of them pass). Each check finding prints its scene, time, selector, the source lines it points at
// (src: file:line), the known fix for its rule, and "⟳ round N" when the same finding survived the last fix.
// Every finding is also written to snaps/findings.json. --infos adds the info findings.
// Only the sheets stay in snaps/: single frames are deleted once they are tiled or measured (full-size: look.mjs).
// A cold first load that hits "Navigation timeout" is retried once with a longer timeout.
// --review adds the scene midpoints + one CTA end frame in snaps/review/ (off by default: the dense sheets show the
// same frames and more, so reading both only costs tokens). --dense takes a frame every 0.6 s per scene and
// one contact sheet per scene: snaps/dense/<scene-id>.jpg (index.md lists each sheet's times), so after a fix only
// that scene's sheet needs looking at. --cuts adds one row of frames across every cut: snaps/cuts/NN-NN.jpg, framed
// around the scene start (projects from before 2026-12-25 with a _plan.cjs: on its handoff).
// --scenes limits the snapshots to some scenes (numbers, ids or line keys; --cuts: the cuts into or out of them); the
// check still runs on the whole project.
// Frame-0 check (DESIGN.md 6.0): after the check, one snapshot at 0.5 s; at least 1.5% of the field (x 24-1056,
// y 270-1340) must be line work (luma > 110), so the hook's main object is on screen by then. Fails below that.
// --allow-sparse-open skips the failure (only when the user wants a deliberately empty opening).
// --still (also part of a full --dense pass): still-frame check (DESIGN.md 0.1). A frame every 0.2 s; the art (the frame
// without the caption band) is compared frame to frame, and any stretch where nothing changes for longer than 1.2 s is
// a warning with its scene and times (a hold on a key number may run to 2 s). The CTA scene is not checked (fixed
// layout). Warnings only: they never block.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { SKILL, projectDir, need, rd, wr, run, hf, r2, ok, fail } from "./_common.mjs";

const argv = process.argv;
const dir = projectDir(argv[2]);
const T = rd(need(path.join(dir, "script/timing.json"), "run audio.mjs first"));
need(path.join(dir, "index.html"), "run assemble.mjs first");
delete process.env.GEMINI_API_KEY; // snapshot would send frames to Gemini; everything stays local
const opt = (k) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : null; };
const has = (k) => argv.includes(k);
const CHANGED = has("--changed");
const SCN = path.join(dir, "scripts/scenes");
const STATE_F = path.join(dir, "snaps/.verify-state.json");
const STATE = fs.existsSync(STATE_F) ? (() => { try { return rd(STATE_F); } catch { return {}; } })() : {};
STATE.scenes = STATE.scenes || {};
const saveState = () => wr(STATE_F, STATE);
const blocking = []; // every blocking problem of this run, reported together before the snapshots

// ---- scene source hashes (for --changed): the scene file, the project modules it requires, the assets they name ----
const reqRe = /require\(\s*["'`](\.{1,2}\/[^"'`]+)["'`]\s*\)/g;
const assetRe = /(?:\.\.\/)*assets\/[\w\-./]+?\.(?:png|jpe?g|webp|svg|gif|mp4|webm|mov|wav|mp3)/gi;
function sceneHash(id) {
  const h = crypto.createHash("sha1"), seen = new Set(), assets = new Set();
  const walk = (f) => {
    if (seen.has(f) || !fs.existsSync(f)) return;
    seen.add(f);
    const s = fs.readFileSync(f, "utf8");
    h.update(path.relative(dir, f) + "\n" + s);
    for (const m of s.matchAll(reqRe)) {
      let p = path.resolve(path.dirname(f), m[1]);
      if (!fs.existsSync(p)) p = [".cjs", ".js", ".json"].map((e) => p + e).find((q) => fs.existsSync(q)) || p;
      if (p.startsWith(dir) && !/node_modules/.test(p) && /\.(c?js|json)$/.test(p)) walk(p);
    }
    for (const m of s.matchAll(assetRe)) assets.add(m[0].replace(/^(\.\.\/)+/, ""));
  };
  walk(path.join(SCN, `${id}.cjs`));
  for (const a of [...assets].sort()) {
    const p = path.join(dir, a);
    if (fs.existsSync(p)) { const st = fs.statSync(p); h.update(`${a}:${st.size}:${Math.round(st.mtimeMs)}`); }
  }
  h.update(fs.readFileSync(path.join(dir, "script/timing.json"), "utf8"));
  return h.digest("hex").slice(0, 16);
}

// the storyboard page must not end in .html: HyperFrames lints every .html in the project as a video
for (const f of fs.existsSync(path.join(dir, "storyboard")) ? fs.readdirSync(path.join(dir, "storyboard")).filter((x) => /\.html$/i.test(x)) : []) {
  const from = path.join(dir, "storyboard", f), to = from.replace(/\.html$/i, ".htm");
  if (fs.existsSync(to)) { console.log(`! storyboard/${f} will fail the lint and ${path.basename(to)} exists too: delete or rename one`); continue; }
  fs.renameSync(from, to); console.log(`! storyboard/${f} renamed to ${path.basename(to)} (HyperFrames lints every .html as a video)`);
}
console.log("── build scenes");
run("node", [path.join(dir, "scripts/build-scenes.cjs")], { cwd: dir });

// ---- direction coverage (workflow/3-animate.md): every hit in direction.md's hit list is built (a "// H07" tag in a scene)
// or logged in direction-deviations.md. Skipped when the project has no direction brief. A failure no longer stops
// here: the check below still runs, so one round shows every problem.
{
  const brief = ["direction.md", "script/direction.md", "storyboard/direction.md"].map((p) => path.join(dir, p)).find((p) => fs.existsSync(p));
  const hits = path.join(SKILL, "../reel-direction/scripts/hits.mjs");
  if (brief && fs.existsSync(hits)) {
    console.log("\n── direction coverage");
    const r = spawnSync("node", [hits, dir, "--coverage"], { encoding: "utf8" });
    const out = ((r.stdout || "") + (r.stderr || "")).trim().split("\n");
    if (out.some((l) => /no ```hits block/.test(l))) console.log("  ⚠ the brief has no hit list (written before reel-direction added it): coverage not checked");
    else {
      console.log(out.filter((l) => /^(coverage|energy|budget)|✗|⚠|^\s*→/.test(l)).map((l) => "  " + l.trim()).join("\n"));
      if (r.status !== 0) blocking.push("direction coverage: tag each listed hit's tween with its id (// H07) or log it in direction-deviations.md (the → lines name the scene)");
      else ok("direction covered");
    }
  } else if (brief) console.log("\n── direction coverage skipped (reel-direction skill not installed)");
}

// ---- check (JSON), compact report ----
const sceneOf = (f) => {
  const file = String(f.sourceFile || f.file || "");
  let m = file.match(/scenes[\\/](\d\d-[\w-]+)\.html/);
  if (m) return m[1];
  m = String(f.selector || "").match(/#(f\d\d)-/);
  if (m) { const s = T.scenes.find((x) => x.p === m[1]); if (s) return s.id; }
  if (/captions/.test(file) || /#cap-/.test(f.selector || "")) return "captions";
  if (/bg\.html/.test(file) || /#bg-/.test(f.selector || "")) return "bg";
  const t = Array.isArray(f.times) && f.times.length ? f.times[0] : f.time;
  if (typeof t === "number") { const s = [...T.scenes].reverse().find((x) => t >= x.start); if (s) return `${s.id}?`; }
  return "";
};
// the source lines a finding points at: "#f05-cz-z3" -> lines with "-cz" in 05-<id>.cjs, else in the shared _*.cjs
function srcOf(f, scene) {
  const m = String(f.selector || "").match(/#(f\d\d)-([A-Za-z0-9]+)/);
  if (!m || !fs.existsSync(SCN)) return "";
  const id = (T.scenes.find((x) => x.p === m[1]) || {}).id || String(scene).replace(/\?$/, "");
  const re = new RegExp(`-${m[2]}(?![A-Za-z0-9])`);
  const cands = [path.join(SCN, `${id}.cjs`), ...fs.readdirSync(SCN).filter((x) => x.startsWith("_") && x.endsWith(".cjs")).map((x) => path.join(SCN, x))];
  for (const c of cands) {
    if (!fs.existsSync(c)) continue;
    const nums = [];
    fs.readFileSync(c, "utf8").split("\n").forEach((l, k) => { if (re.test(l) && nums.length < 4) nums.push(k + 1); });
    if (nums.length) return `${path.relative(dir, c).replace(/\\/g, "/")}:${nums.join(",")}`;
  }
  return "";
}
// the known fix for a rule, printed with its first finding (these were each a repeat verify round in earlier reels)
const KNOWN = {
  overlapping_gsap_tweens: "two tweens on the same property of one element overlap in time (often a zoom in and its zoom out, or a scene's tween and a shared module's tween on one id). Retime so one ends before the next starts, or merge them into one keyframes tween; fix every listed element in the same batch.",
  gsap_css_transform_conflict: "the element has a transform in its inline style and GSAP also animates transform properties. Move the static transform into gsap.set (x / y / rotation / scale / transformOrigin), or animate a wrapper div instead of the element.",
  contrast_aa_failure: "use the 'passes:' colour on the text (or darken / lighten its plate). Captions over a light ground: the scene returns capLight. A dark-filled element fading in: a clipPath wipe or a tl.set swap instead of an opacity fade.",
  gsap_timeline_set_initial_hide: "move the hides to gsap.set outside the timeline.",
  gsap_tween_tail: "a tween runs past its scene's end (or an exit starts before its entrance ends); end it inside the scene.",
  gsap_repeated_fromto_without_baseline: "give the element its start state once with gsap.set (B.set), then .to or fromTo with immediateRender: false (B.ft); for a drop use B.drop.",
  negative_z_index: "restructure the elements; don't use z-index -1.",
  duplicate_media_discovery_risk: "draw the second copy of the same img as a CSS background: url(...).",
  nested_media_start_basis_ambiguous: "set data-hf-media-start-basis explicitly on the nested video/audio (the finding's fix line names the value).",
};
function check(extra = []) {
  const r = hf(["check", "--strict", "--json", ...extra], { cwd: dir, capture: true, allowFail: true });
  const out = r.stdout || "", i = out.indexOf("{");
  try { return JSON.parse(out.slice(i)); } catch {
    console.log((out + (r.stderr || "")).slice(-3000));
    fail("check didn't return its JSON report (output above)");
  }
}
console.log("\n── hyperframes check --strict");
let J = check();
const SECTIONS = ["lint", "runtime", "layout", "motion", "contrast"];
const all = (j) => SECTIONS.flatMap((k) => ((j[k] && j[k].findings) || []).map((f) => ({ ...f, section: k })));
if (!J.ok && all(J).some((f) => /Navigation timeout/i.test(f.message || ""))) {
  console.log("  cold first load timed out; retrying once with --timeout=40000");
  J = check(["--timeout=40000"]);
}
const F = all(J), showInfo = has("--infos");
console.log("  " + SECTIONS.map((k) => {
  const s = J[k] || {};
  if (k === "contrast" && s.checked != null) return `contrast ${s.passed}/${s.checked}`;
  return `${k} ${s.errorCount || 0}e ${s.warningCount || 0}w${s.infoCount ? ` (${s.infoCount} info)` : ""}`;
}).join(" · "));
const shown = F.filter((f) => f.severity !== "info" || showInfo);
const prevRounds = new Map((STATE.findings || []).map((x) => [x.key, x.rounds]));
const rows = shown.map((f) => {
  const scene = sceneOf(f), code = f.code || f.rule || "";
  const key = `${f.section}|${code}|${String(scene).replace(/\?$/, "")}|${f.selector || ""}`;
  return { f, scene, code, key, rounds: (prevRounds.get(key) || 0) + 1, src: srcOf(f, scene) };
});
// one line per rule first, so the same mistake in several places gets fixed in one batch
const byRule = new Map();
for (const r of rows) if (r.f.severity !== "info") { const g = byRule.get(r.code) || new Set(); g.add(r.scene || "?"); byRule.set(r.code, g); }
if (byRule.size && rows.length > 1) console.log("  by rule: " + [...byRule].map(([c, s]) => `${c} ×${rows.filter((r) => r.code === c).length} (${[...s].join(", ")})`).join(" · "));
const told = new Set();
for (const { f, scene, code, rounds, src } of rows) {
  const t = Array.isArray(f.times) && f.times.length ? f.times.map((x) => r2(x)).join(",") : f.time != null ? r2(f.time) : "";
  const icon = f.severity === "error" ? "✗" : f.severity === "warning" ? "⚠" : "ℹ";
  console.log(`  ${icon} [${f.section}] ${code} ${scene}${t !== "" ? ` t=${t}` : ""} ${f.selector || ""}${rounds > 1 ? `   ⟳ round ${rounds}: the last fix didn't clear this one` : ""}`);
  console.log(`      ${String(f.message || "").replace(/\s+/g, " ").slice(0, 300)}`);
  // what the finding is ON, so no one has to dig through the JSON report: the visible text, the element it collides
  // with, and for contrast the two colours and the colour that would pass
  const on = [f.text ? `text "${String(f.text).slice(0, 60)}"` : "", f.containerSelector ? `vs ${f.containerSelector}` : "",
    f.fg ? `fg ${f.fg} on bg ${f.bg}${f.suggestedColor ? ` (passes: ${f.suggestedColor})` : ""}` : ""].filter(Boolean).join(" · ");
  if (on) console.log(`      on: ${on}`);
  if (src) console.log(`      src: ${src}`);
  if (f.fixHint || f.fix) console.log(`      fix: ${String(f.fixHint || f.fix).replace(/\s+/g, " ").slice(0, 300)}`);
  if (KNOWN[code] && !told.has(code)) { told.add(code); console.log(`      known fix: ${KNOWN[code]}`); }
  if (rounds > 1 && !f.fixHint && !f.fix && !KNOWN[code]) console.log(`      (survived ${rounds - 1} fix(es): look at the root cause, not the symptom)`);
}
STATE.findings = rows.filter((r) => r.f.severity !== "info").map((r) => ({ key: r.key, rounds: r.rounds }));
fs.mkdirSync(path.join(dir, "snaps"), { recursive: true });
fs.writeFileSync(path.join(dir, "snaps/findings.json"), JSON.stringify(rows.map((r) => ({
  severity: r.f.severity, section: r.f.section, rule: r.code, scene: r.scene, selector: r.f.selector || "", time: r.f.time ?? (r.f.times || [])[0] ?? null,
  message: r.f.message || "", text: r.f.text || "", fg: r.f.fg, bg: r.f.bg, passes: r.f.suggestedColor, src: r.src,
  fix: r.f.fixHint || r.f.fix || "", known: KNOWN[r.code] || "", rounds: r.rounds,
})), null, 2) + "\n");
fs.rmSync(path.join(dir, ".hyperframes/artifacts"), { recursive: true, force: true }); // HyperFrames' own copy of every report and hand-made snapshot
if (!J.ok) blocking.push(`check: ${rows.filter((r) => r.f.severity !== "info").length} error(s)/warning(s) (all listed above, also in snaps/findings.json)`);
else ok("check clean");

// ---- frame-0 check (DESIGN.md 6.0): the hook's main object is on screen by 0.5 s ----
{
  const AT = 0.5, MIN = 1.5, F0 = path.join(dir, "snaps/frame0"), KEEP0 = path.join(dir, "snaps/frame0.png"); // the frame is kept only when it fails
  fs.rmSync(F0, { recursive: true, force: true });
  fs.rmSync(KEEP0, { force: true });
  console.log(`\n── frame-0 check (line work in the field at ${AT} s, needs ≥ ${MIN}%)`);
  hf(["snapshot", "--at", String(AT), "--no-end", "--timeout=30000", "-o", "snaps/frame0"], { cwd: dir, capture: true });
  const png = fs.existsSync(F0) && fs.readdirSync(F0).find((f) => /^frame-\d+-at-[\d.]+s\.png$/.test(f));
  if (!png) blocking.push(`frame-0 check: no snapshot at ${AT} s in ${F0}`);
  else {
    const r = spawnSync("ffmpeg", ["-v", "error", "-i", path.join(F0, png), "-frames:v", "1", "-vf",
      "scale=1080:1920,crop=1032:1070:24:270,scale=516:535,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 16 << 20 });
    if (r.status !== 0 || !r.stdout || !r.stdout.length) fail(`frame-0 check: ffmpeg couldn't read ${png}\n${String(r.stderr || "").slice(-500)}`);
    let lit = 0;
    for (const v of r.stdout) if (v > 110) lit++;
    const pct = r2((100 * lit) / r.stdout.length);
    const msg = `field ${pct}% drawn at ${AT} s. Reels that open full measure 2-4% at 0.5 s; an empty opening measures under 1%.`;
    if (pct >= MIN) ok(`frame-0: ${msg}`);
    else if (has("--allow-sparse-open")) console.log(`  ⚠ frame-0 (allowed by --allow-sparse-open): ${msg}`);
    else {
      fs.copyFileSync(path.join(F0, png), KEEP0);
      console.log(`  ✗ frame-0: ${msg} See ${KEEP0}\n    Fix: draw the hook's main object (and its number) at frame 0, or finish its entrance by ${AT} s; only secondary parts may draw in after (DESIGN.md 6.0, 7 "First frame").`);
      blocking.push("frame-0: the hook's main object isn't on screen at 0.5 s");
    }
  }
  fs.rmSync(F0, { recursive: true, force: true });
}

// ---- all blocking problems at once ----
if (blocking.length) {
  saveState();
  const snapFlags = ["--changed", "--dense", "--cuts", "--review", "--scenes", "--small"].filter((k) => has(k));
  const again = snapFlags.length ? `\n  No snapshots were taken (they run only after a clean run): re-run with the same flags (${argv.slice(3).join(" ")}) once it passes.` : "";
  fail(`${blocking.length} blocking problem(s):\n  - ${blocking.join("\n  - ")}\n  Fix all of them in one batch (patch.mjs, then --verify), then run verify again.${again}`);
}

// ---- snapshots ----
// tile frames [{ f, t }] into one contact sheet: left to right, top to bottom, `cols` to a row, each at 360 x 640
// (--small: 240 x 427, under half the pixels to read: enough to check timing and layout after a fix)
const SMALL = has("--small") || CHANGED;
const TW = SMALL ? 240 : 360, TH = SMALL ? 427 : 640;
function sheet(fr, out, cols) {
  const W = TW, H = TH, c = Math.min(fr.length, cols), rows = Math.ceil(fr.length / c);
  const fc = fr.map((_, k) => `[${k}:v]scale=${W}:${H}[v${k}]`), rl = [];
  for (let r = 0; r < rows; r++) {
    const ks = fr.map((_, k) => k).slice(r * c, r * c + c), lab = ks.map((k) => `[v${k}]`).join("");
    fc.push(`${lab}${ks.length > 1 ? `hstack=inputs=${ks.length},` : ""}pad=${c * W}:${H}:0:0:color=0x111214[r${r}]`);
    rl.push(`[r${r}]`);
  }
  fc.push(rows > 1 ? `${rl.join("")}vstack=inputs=${rows}[out]` : `[r0]null[out]`);
  run("ffmpeg", ["-v", "error", "-y", ...fr.flatMap((x) => ["-i", x.f]), "-filter_complex", fc.join(";"), "-map", "[out]", "-frames:v", "1", "-q:v", "4", out]);
  return { file: out, w: c * W, h: rows * H };
}
// stack this round's sheets into as few images as possible (each at most 6 tile rows tall), with a grey rule between
function combine(items) {
  for (const f of fs.readdirSync(path.join(dir, "snaps"))) if (/^round(-\d+)?\.jpg$/.test(f)) fs.rmSync(path.join(dir, "snaps", f));
  const MAXH = TH * 6, chunks = [];
  let cur = [], hh = 0;
  for (const it of items) { if (cur.length && hh + it.h > MAXH) { chunks.push(cur); cur = []; hh = 0; } cur.push(it); hh += it.h + 8; }
  if (cur.length) chunks.push(cur);
  return chunks.map((ch, k) => {
    const out = path.join(dir, `snaps/round${chunks.length > 1 ? `-${k + 1}` : ""}.jpg`);
    if (ch.length === 1) fs.copyFileSync(ch[0].file, out);
    else {
      const MW = Math.max(...ch.map((x) => x.w));
      const fc = ch.map((x, i) => `[${i}:v]pad=${MW}:${x.h + 8}:0:0:color=0x5a5e66[p${i}]`);
      fc.push(`${ch.map((_, i) => `[p${i}]`).join("")}vstack=inputs=${ch.length}[out]`);
      run("ffmpeg", ["-v", "error", "-y", ...ch.flatMap((x) => ["-i", x.file]), "-filter_complex", fc.join(";"), "-map", "[out]", "-frames:v", "1", "-q:v", "4", out]);
    }
    return { out, labels: ch.map((x) => x.label) };
  });
}
const DENSE = has("--dense") || CHANGED;
const STILL = has("--still") || (has("--dense") && !CHANGED && !opt("--scenes"));
const snapAny = has("--review") || DENSE || has("--cuts") || STILL;
if (!has("--no-snap") && snapAny) {
  let pick = opt("--scenes");
  if (CHANGED && !pick) {
    const ch = T.scenes.filter((s) => STATE.scenes[s.id] !== sceneHash(s.id));
    if (!ch.length) { console.log("\n── --changed: no scene changed since its last sheet; no snapshots taken"); saveState(); process.exit(0); }
    if (!Object.keys(STATE.scenes).length) console.log("\n── --changed: no earlier sheets recorded, so every scene counts as changed");
    pick = ch.map((s) => s.id).join(",");
    console.log(`\n── --changed: ${ch.length} scene(s) changed since their last sheet: ${pick}`);
  }
  const want = pick ? pick.split(",").map((x) => x.trim()).filter(Boolean) : null;
  const SC = want ? T.scenes.filter((s) => want.some((w) => s.id === w || s.line === w || s.id.startsWith(w.padStart(2, "0") + "-"))) : T.scenes;
  if (!SC.length) fail(`--scenes ${pick} matches no scene (${T.scenes.map((s) => s.id).join(", ")})`);
  const made = []; // this round's sheets, for snaps/round.jpg
  const last = T.scenes[T.scenes.length - 1];
  const at = SC.map((s) => r2(s.start + s.dur / 2));
  if (SC.includes(last)) at.push(r2(T.total - 0.4));
  if (has("--review")) {
    console.log(`\n── snapshots${want ? ` (${SC.map((s) => s.id).join(", ")})` : ""} at ${at.join(", ")}`);
    hf(["snapshot", "--at", at.join(","), "--no-end", "--timeout=30000", "-o", "snaps/review"], { cwd: dir, capture: true });
    ok(`snapshots: ${path.join(dir, "snaps/review")} (contact-sheet.jpg)`);
  }
  if (DENSE) {
    const D = path.join(dir, "snaps/dense"), FR = path.join(D, "frames");
    fs.rmSync(FR, { recursive: true, force: true });
    fs.mkdirSync(FR, { recursive: true });
    const per = SC.map((s) => { const ts = []; for (let t = s.start + 0.3; t < s.start + s.dur - 0.05; t += 0.6) ts.push(r2(t)); return { s, ts }; });
    const dn = per.flatMap((x) => x.ts);
    console.log(`\n── dense snapshots: ${dn.length} frames in ${SC.length} scene(s)`);
    hf(["snapshot", "--at", dn.join(","), "--no-end", "--timeout=30000", "-o", "snaps/dense/frames"], { cwd: dir, capture: true });
    const files = fs.readdirSync(FR).filter((f) => /^frame-\d+-at-[\d.]+s\.png$/.test(f))
      .map((f) => ({ f: path.join(FR, f), t: +f.match(/-at-([\d.]+)s\.png$/)[1] }));
    for (const f of fs.readdirSync(FR)) if (/^contact-sheet/.test(f)) fs.rmSync(path.join(FR, f));
    // one sheet per scene: frames left to right, top to bottom, 6 to a row
    const index = ["# Dense contact sheets (one per scene; frames left to right, top to bottom)", ""];
    for (const { s, ts } of per) {
      const fr = ts.map((t) => files.find((x) => Math.abs(x.t - t) < 0.006)).filter(Boolean);
      if (!fr.length) continue;
      made.push({ ...sheet(fr, path.join(D, `${s.id}.jpg`), 6), label: s.id });
      STATE.scenes[s.id] = sceneHash(s.id); // this scene's sheet now matches its source
      index.push(`- ${s.id}.jpg (${s.start}-${r2(s.start + s.dur)}s): ${fr.map((x) => x.t).join(" ")}`);
      console.log(`  ${s.id}.jpg  ${fr.length} frames: ${fr.map((x) => x.t).join(" ")}`);
    }
    fs.rmSync(FR, { recursive: true, force: true });
    fs.writeFileSync(path.join(D, "index.md"), index.join("\n") + "\n");
    ok(`dense sheets: ${D} (<scene-id>.jpg, times in index.md)`);
  }
  if (has("--cuts")) {
    // one row per cut, framed on the handoff when _plan.cjs has one (t0 .. land), else around the scene start
    // (implode, hold cut, plain fade): the dense 0.6 s grid skips straight over these, and they are where cut bugs show
    let P = null;
    const pf = path.join(dir, "scripts/scenes/_plan.cjs");
    if (fs.existsSync(pf)) { try { P = createRequire(import.meta.url)(pf); } catch (e) { console.log(`  (couldn't load _plan.cjs: ${e.message.split("\n")[0]})`); } }
    const keyOf = (i) => (P && P.KEYS && P.KEYS[i]) || T.scenes[i].line;
    const cuts = [];
    for (let i = 1; i < T.scenes.length; i++) {
      const a = T.scenes[i - 1], b = T.scenes[i];
      if (want && !SC.includes(a) && !SC.includes(b)) continue;
      const h = P && P.H ? Object.values(P.H).find((x) => x.from === keyOf(i - 1) && x.to === keyOf(i)) : null;
      const c = b.start, ts = h
        ? [h.t0 - 0.1, h.t0 + (c - h.t0) / 2, c - 0.03, c + 0.03, c + (h.land - c) / 2, h.land, h.land + 0.3]
        : [c - 0.5, c - 0.3, c - 0.15, c - 0.04, c + 0.04, c + 0.2, c + 0.45];
      cuts.push({ a, b, kind: h ? `handoff ${Object.keys(P.H).find((k) => P.H[k] === h)}` : "cut", ts: [...new Set(ts.map((t) => r2(Math.min(T.total - 0.02, Math.max(0, t)))))] });
    }
    const C = path.join(dir, "snaps/cuts"), CF = path.join(C, "frames");
    fs.rmSync(C, { recursive: true, force: true });
    fs.mkdirSync(CF, { recursive: true });
    const ct = [...new Set(cuts.flatMap((x) => x.ts))].sort((x, y) => x - y);
    console.log(`\n── cut snapshots: ${ct.length} frames around ${cuts.length} cut(s)`);
    hf(["snapshot", "--at", ct.join(","), "--no-end", "--timeout=30000", "-o", "snaps/cuts/frames"], { cwd: dir, capture: true });
    const files = fs.readdirSync(CF).filter((f) => /^frame-\d+-at-[\d.]+s\.png$/.test(f))
      .map((f) => ({ f: path.join(CF, f), t: +f.match(/-at-([\d.]+)s\.png$/)[1] }));
    const index = ["# Cut sheets (one row per cut: frames left to right across the cut)", ""];
    for (const { a, b, kind, ts } of cuts) {
      const fr = ts.map((t) => files.find((x) => Math.abs(x.t - t) < 0.006)).filter(Boolean);
      if (!fr.length) continue;
      const name = `${a.id.slice(0, 2)}-${b.id.slice(0, 2)}.jpg`;
      made.push({ ...sheet(fr, path.join(C, name), fr.length), label: `cut ${a.id.slice(0, 2)}-${b.id.slice(0, 2)}` });
      index.push(`- ${name} (${a.id} -> ${b.id}, ${kind} at ${b.start}s): ${fr.map((x) => x.t).join(" ")}`);
      console.log(`  ${name}  ${kind.padEnd(10)} ${fr.map((x) => x.t).join(" ")}`);
    }
    fs.rmSync(CF, { recursive: true, force: true });
    fs.writeFileSync(path.join(C, "index.md"), index.join("\n") + "\n");
    ok(`cut sheets: ${C} (NN-NN.jpg, times in index.md)`);
  }
  if (STILL) {
    // still-frame check (DESIGN.md 0.1): nothing on the art may stay still longer than 1.2 s (a hold on a key number
    // up to 2 s). Every 0.2 s, the frame above the caption band (y 0-1380), grey and quartered, is compared with the
    // one before; a step "moves" when more than 0.05% of its pixels change by more than 12 levels.
    const STEP = 0.2, LIMIT = 1.2, HOLD = 2.0, S = path.join(dir, "snaps/still");
    fs.rmSync(S, { recursive: true, force: true });
    fs.mkdirSync(S, { recursive: true });
    const cta = T.scenes[T.scenes.length - 1];
    const SS = SC.filter((x) => x !== cta);
    const ts = [];
    for (const x of SS) for (let t = x.start + 0.05; t < x.start + x.dur - 0.02; t += STEP) ts.push(r2(t));
    console.log(`\n── still-frame check: ${ts.length} frames every ${STEP} s (warns on a still stretch over ${LIMIT} s)`);
    hf(["snapshot", "--at", ts.join(","), "--no-end", "--timeout=30000", "-o", "snaps/still"], { cwd: dir, capture: true });
    const fr = fs.readdirSync(S).filter((f) => /^frame-\d+-at-[\d.]+s\.png$/.test(f))
      .map((f) => ({ f: path.join(S, f), t: +f.match(/-at-([\d.]+)s\.png$/)[1] })).sort((a, b) => a.t - b.t);
    const grey = (f) => {
      const r = spawnSync("ffmpeg", ["-v", "error", "-i", f, "-frames:v", "1", "-vf", "scale=1080:1920,crop=1080:1380:0:0,scale=270:345,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 16 << 20 });
      return r.status === 0 && r.stdout && r.stdout.length ? r.stdout : null;
    };
    const runs = [];
    let prev = null, prevT = null, from = null, scene = null;
    const close = (t) => { if (from != null && t - from > LIMIT + 1e-6) runs.push({ a: from, b: t, scene }); from = null; };
    for (const { f, t } of fr) {
      const sc = SS.find((x) => t >= x.start && t < x.start + x.dur);
      const g = grey(f);
      if (!g) continue;
      const cont = prev && prev.length === g.length && sc === scene && t - prevT < STEP * 1.6;
      if (cont) {
        let n = 0;
        for (let i = 0; i < g.length; i++) if (Math.abs(g[i] - prev[i]) > 12) n++;
        if (n > g.length * 0.0005) close(prevT);
        else if (from == null) from = prevT;
      } else close(prevT ?? t);
      prev = g; prevT = t; scene = sc;
      if (!cont) from = null;
    }
    close(prevT);
    if (!runs.length) ok(`still-frame check: nothing on the art stays still longer than ${LIMIT} s`);
    else {
      console.log(`  ⚠ ${runs.length} still stretch(es) over ${LIMIT} s (DESIGN.md 0.1):`);
      for (const r of runs) {
        const d = r2(r.b - r.a);
        console.log(`    ${r.scene ? r.scene.id : "?"}  ${r.a}-${r.b} s  still ${d} s${d <= HOLD ? " (fine only if it is a hold on a key number)" : ""}`);
      }
      console.log("    Fix: add a move, a push-in or the next beat inside the stretch, or end the beat sooner (move list, DESIGN.md 0.2).");
    }
    fs.rmSync(S, { recursive: true, force: true });
  }
  saveState();
  if (want && made.length) {
    const R = combine(made);
    console.log(`\n── this round in ${R.length} image(s); read ${R.length > 1 ? "these" : "this"}, not the separate sheets:`);
    for (const r of R) console.log(`  ${r.out}  (top to bottom: ${r.labels.join(", ")})`);
  }
} else saveState();
