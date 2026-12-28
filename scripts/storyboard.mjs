// The storyboard in one call: writes storyboard/storyboard.htm, draws every frame, checks it and tiles the frames.
// Usage: node storyboard.mjs <projectDir> [--at 1.8,2.3] [--big] [--open]
//   --at    only the frames nearest these reel seconds (after a change)
//   --big   540 px wide frames instead of 270 (to judge the drawing of a few frames; use with --at)
//   --open  also open the page in the browser, for the user
// Writes storyboard/_sheet-N.jpg (15 frames each; --at writes _sheet-at.jpg). Reports what the eye misses on a sheet:
// images that didn't load, text under 26 px or outside the field, hits in no frame.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { projectDir, need, run, ok, fail } from "./_common.mjs";
import { loadBoard, nearest, drawFrames } from "./_board.mjs";
import { sheet } from "./peek.mjs";

const a = process.argv.slice(2), at = a.includes("--at") ? a[a.indexOf("--at") + 1] : null;
const dir = projectDir(a.find((x, i) => !x.startsWith("--") && a[i - 1] !== "--at"));
run("node", [need(path.join(dir, "storyboard/make-storyboard.cjs"))], { cwd: dir });
const bd = loadBoard(dir), frames = at ? nearest(bd.SB.FRAMES, at) : bd.SB.FRAMES;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "reel-sb-")), file = (i) => path.join(tmp, `${i}.jpg`);
try {
  const res = await drawFrames(dir, bd, frames, file, { audit: true });
  const probs = new Map();   // the same text in several frames is one line
  for (const r of res) {
    for (const b of r.bad) { const k = `image not loaded: ${b}`; probs.set(k, [...(probs.get(k) || []), r.t]); }
    for (const [q, p] of r.text) { const k = `${q} ${p}`; probs.set(k, [...(probs.get(k) || []), r.t]); }
  }
  const lines = [...probs].map(([k, ts]) => `  ${k}  at ${[...new Set(ts)].join(", ")} s`);
  if (lines.length) console.log(`! to check (small text inside a real screen's replica may be fine):\n${lines.slice(0, 25).join("\n")}${lines.length > 25 ? `\n  ... ${lines.length - 25} more` : ""}`);
  const items = frames.map((f, i) => ({ file: file(i), label: `${f.t} s` })), big = a.includes("--big"), outs = [], PER = big ? 6 : 15;
  if (!at) for (const f of fs.readdirSync(path.join(dir, "storyboard"))) if (/^_sheet-.*\.jpg$/.test(f)) fs.rmSync(path.join(dir, "storyboard", f));
  for (let k = 0; k * PER < items.length; k++) outs.push(await sheet(items.slice(k * PER, k * PER + PER), path.join(dir, `storyboard/_sheet-${at ? "at" + (k ? k + 1 : "") : k + 1}.jpg`), { cols: big ? 3 : 5, tw: big ? 540 : 270, dims: false }));
  ok(`${frames.length} frame(s): look at ${outs.join(", ")}`);
} catch (e) { fail(e.stack || e.message); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
const page = path.join(dir, "storyboard/storyboard.htm");
if (a.includes("--open")) run(process.platform === "win32" ? "explorer" : process.platform === "darwin" ? "open" : "xdg-open", [page], { allowFail: true, capture: true });
console.log(`page for the user: ${page}`);
