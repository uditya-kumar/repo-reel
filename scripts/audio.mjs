// Steps 4-7 in one go, after the script is approved: tts -> transcribe -> align -> timing -> captions -> assemble.
// (The _plan.cjs stub step was dropped after the BatteryHub reel: the plan was always rewritten by hand. plan.mjs
// still writes a stub when run on its own.)
// Usage: node audio.mjs <projectDir> [--from align]   (--from skips earlier steps, e.g. after editing words by hand)
//        node audio.mjs <projectDir> --voice <file>   (your own recording instead of Kokoro: voice.mjs replaces
//                                                     tts -> transcribe -> align, then timing ... assemble run as usual)
//        node audio.mjs <projectDir> --voice <file> --tighten   (also cut the recording's pauses; loudness levelled once)
// A project that uses your own voice is never re-voiced by Kokoro by accident: a plain run (or --from tts) stops and
// says how to go on; --tts replaces your recording with Kokoro on purpose.
import fs from "node:fs";
import path from "node:path";
import { CFG, HERE, projectDir, run, fail } from "./_common.mjs";

const dir = projectDir(process.argv[2]);
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const voice = arg("--voice");
const STEPS = [
  ["tts", CFG.python, [path.join(HERE, "tts.py"), dir]],
  ["transcribe", "node", [path.join(HERE, "transcribe.mjs"), dir]],
  ["align", "node", [path.join(HERE, "align.mjs"), dir]],
  ["timing", "node", [path.join(HERE, "timing.mjs"), dir]],
  ["captions", "node", [path.join(HERE, "captions.mjs"), dir]],
  ["assemble", "node", [path.join(HERE, "assemble.mjs"), dir]],
];
let steps;
if (voice) {
  if (arg("--from")) fail("--voice and --from don't mix: --voice always starts from the recording");
  steps = [["voice", "node", [path.join(HERE, "voice.mjs"), dir, path.resolve(voice), ...(process.argv.includes("--tighten") ? ["--tighten"] : [])]], ...STEPS.slice(3)];
} else {
  const f = arg("--from");
  const from = f ? STEPS.findIndex((s) => s[0] === f) : 0;
  if (from < 0) fail(`--from must be one of ${STEPS.map((s) => s[0]).join(", ")}`);
  const nj = path.join(dir, "assets/audio/narration.json");
  const own = fs.existsSync(nj) && JSON.parse(fs.readFileSync(nj, "utf8")).source === "user";
  if (own && from === 0 && !process.argv.includes("--tts"))
    fail("this project uses your own recording (narration.json source: user), so Kokoro would replace it.\n" +
      "  re-voice it:   node audio.mjs <dir> --voice <file>\n  later steps:   node audio.mjs <dir> --from align (or timing, captions, ...)\n" +
      "  switch to TTS: node audio.mjs <dir> --tts");
  steps = STEPS.slice(from);
}
for (const [name, cmd, args] of steps) {
  console.log(`\n══ ${name}`);
  run(cmd, args, { cwd: dir });
  if (name === "voice") compareVoice();
}

// Your own recording: does it say what lines.json says? (Script.txt is reused between reels and can be stale; the
// voice wins.) Printed here so nobody has to dump the transcript by hand.
function compareVoice() {
  const tj = path.join(dir, "assets/audio/transcript.json"), lj = path.join(dir, "script/lines.json");
  if (!fs.existsSync(tj) || !fs.existsSync(lj)) return;
  const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "");
  const T = JSON.parse(fs.readFileSync(tj, "utf8")), tw = (T.words || T).map((w) => w.text || w.word);
  const sw = JSON.parse(fs.readFileSync(lj, "utf8")).flatMap((l) => l.text.split(/\s+/));
  const A = sw.map(norm).filter(Boolean), B = tw.map(norm).filter(Boolean);
  console.log("\n══ voice vs script");
  if (A.join("") === B.join("")) { console.log("✓ the voice matches lines.json word for word"); return; }
  // word-level diff (LCS), shown as script -> voice runs
  const m = A.length, n = B.length, L = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, ds = [], dv = [];
  // number spelling = the run differs only in digits / number words ("twelve" vs "12"); any other word is a real change
  const NUMW = /^(\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|and|k)$/;
  const rest = (ws) => ws.filter((w) => !NUMW.test(w)).join("");
  const flush = () => {
    if ((ds.length || dv.length) && ds.join("") !== dv.join("")) {
      const num = /\d/.test(ds.join("") + dv.join("")) && rest(ds) === rest(dv);
      out.push(`${num ? "  (number spelling, fine)" : ""}  script "${ds.join(" ")}" -> voice "${dv.join(" ")}"`);
    }
    ds = []; dv = [];
  };
  while (i < m || j < n) {
    if (i < m && j < n && A[i] === B[j]) { flush(); i++; j++; }
    else if (j < n && (i >= m || L[i][j + 1] >= L[i + 1][j])) dv.push(B[j++]);
    else ds.push(A[i++]);
  }
  flush();
  const real = out.filter((x) => !/number spelling/.test(x)).length;
  if (!out.length) { console.log("✓ the voice matches lines.json (only split words differ)"); return; }
  console.log(real ? `! ${real} wording difference(s): the voice wins: fix lines.json, then --from align` : "✓ the voice matches lines.json (only number spelling differs; align.mjs resolves it)");
  console.log(out.slice(0, 15).join("\n"));
}
console.log(`\nnext: read script/cues.md (word times) and API.md (kit helpers), write scripts/scenes/_plan.cjs (a call to L.plan; API.md "plan"), write scripts/scenes/NN-<id>.cjs per scene, then node "${path.join(HERE, "verify.mjs")}" "${dir}"`);
