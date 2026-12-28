// Storyboard vs reel: every storyboard key frame beside the reel's own frame at the same second (workflow/3-animate.md).
// Usage: node compare.mjs <projectDir> [--at 1.8,2.3] [--build]
//   --at     only the frames nearest these reel seconds (a fix round)
//   --build  run build-scenes.cjs first (verify.mjs already builds)
// Draws each FRAMES entry of storyboard/make-storyboard.cjs alone (its ground, no pink notes), snapshots the reel at the
// same times, and tiles the pairs (storyboard left, reel right) into snaps/compare/pairs-N.jpg, 3 pairs to a row.
// Prints each pair's likeness (SSIM of the art, y 0-1340; captions are for the eye), worst first.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { CFG, projectDir, run, ok, fail } from "./_common.mjs";
import { loadBoard, nearest, drawFrames } from "./_board.mjs";

delete process.env.GEMINI_API_KEY; // snapshot would send frames to Gemini; everything stays local
const argv = process.argv.slice(2), dir = projectDir(argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--at"));
const LOW = 0.97; // below this the pair is listed as different
// a command run beside others: resolves to its stderr
const bg = (cmd, args, o = {}) => new Promise((res, rej) => {
  let err = ""; const p = spawn(cmd, args, { cwd: dir, stdio: ["ignore", "ignore", "pipe"], ...o });
  p.stderr.on("data", (d) => { err += d; }); p.on("error", rej);
  p.on("close", (c) => (c ? rej(new Error(`${cmd} exited ${c}\n${err.slice(-1500)}`)) : res(err)));
});
const bd = loadBoard(dir), SB = bd.SB;
if (argv.includes("--build")) run("node", ["scripts/build-scenes.cjs"], { cwd: dir });

const frames = argv.includes("--at") ? nearest(SB.FRAMES, argv[argv.indexOf("--at") + 1]) : SB.FRAMES;
const OUT = path.join(dir, "snaps/compare");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// the reel side, taken while the storyboard side is drawn
const snap = bg("npx", ["--yes", CFG.hyperframes, "snapshot", "--at", frames.map((f) => f.t).join(","), "--no-end", "--timeout=30000", "-o", "snaps/compare/reel"], { shell: true });
snap.catch(() => {});   // reported at the await below

// the storyboard side
for (const r of await drawFrames(dir, bd, frames, (i) => path.join(OUT, `sb-${i}.png`))) if (r.bad.length) console.log(`! storyboard frame ${r.t}s: image(s) not loaded: ${r.bad.join(", ")}`);

await snap.catch((e) => fail(e.message));
const shots = fs.readdirSync(path.join(OUT, "reel")).map((f) => ({ f, m: f.match(/-at-([\d.]+)s\.png$/) })).filter((x) => x.m).map((x) => ({ f: path.join(OUT, "reel", x.f), t: +x.m[1] }));
const pair = async (f, i) => {
  const reel = shots.find((x) => Math.abs(x.t - f.t) < 0.006);
  if (!reel) fail(`no reel snapshot at ${f.t}s in ${path.join(OUT, "reel")}`);
  const sb = path.join(OUT, `sb-${i}.png`), pre = "scale=1080:1920,crop=1080:1340:0:0,scale=540:-2,format=yuv420p";
  const err = await bg("ffmpeg", ["-hide_banner", "-i", sb, "-i", reel.f, "-filter_complex", `[0:v]${pre}[a];[1:v]${pre}[b];[a][b]ssim`, "-f", "null", "-"]);
  return { t: f.t, sb, reel: reel.f, s: +(err.match(/All:([\d.]+)/) || [])[1] };
};
const pairs = [];
for (let i = 0; i < frames.length; i += 6) pairs.push(...await Promise.all(frames.slice(i, i + 6).map((f, k) => pair(f, i + k))));
const PER = 9, W = 300, H = 533;
for (let k = 0; k * PER < pairs.length; k++) {
  const ch = pairs.slice(k * PER, k * PER + PER), fc = [], rows = Math.ceil(ch.length / 3);
  ch.forEach((_, i) => fc.push(`[${2 * i}:v]scale=${W}:${H}[a${i}];[${2 * i + 1}:v]scale=${W}:${H}[b${i}];[a${i}][b${i}]hstack,pad=${2 * W + 16}:${H + 16}:8:8:color=0x5b6070[p${i}]`));
  for (let r = 0; r < rows; r++) {
    const ks = ch.map((_, i) => i).slice(r * 3, r * 3 + 3);
    fc.push(`${ks.map((i) => `[p${i}]`).join("")}${ks.length > 1 ? `hstack=inputs=${ks.length},` : ""}pad=${3 * (2 * W + 16)}:${H + 16}:0:0[r${r}]`);
  }
  fc.push(`${Array.from({ length: rows }, (_, r) => `[r${r}]`).join("")}${rows > 1 ? `vstack=inputs=${rows}` : "null"}[out]`);
  const out = path.join(OUT, `pairs-${k + 1}.jpg`);
  run("ffmpeg", ["-v", "error", "-y", ...ch.flatMap((x) => ["-i", x.sb, "-i", x.reel]), "-filter_complex", fc.join(";"), "-map", "[out]", "-frames:v", "1", "-q:v", "4", out]);
  console.log(`  pairs-${k + 1}.jpg  ${ch.map((x) => x.t).join(" ")}`);
}
fs.rmSync(path.join(OUT, "reel"), { recursive: true, force: true }); // only the pairs stay
for (const x of pairs) fs.rmSync(x.sb, { force: true });
const low = pairs.filter((x) => !(x.s >= LOW)).sort((a, b) => a.s - b.s);
if (low.length) console.log(`\n! ${low.length} of ${pairs.length} frames differ from the storyboard (likeness under ${LOW}):\n${low.map((x) => `  ${x.t}s  ${x.s.toFixed(3)}`).join("\n")}`);
ok(`compared ${pairs.length} frame(s), lowest likeness ${Math.min(...pairs.map((x) => x.s)).toFixed(3)}. Look at ${path.join(OUT, "pairs-*.jpg")} (storyboard left, reel right)`);
