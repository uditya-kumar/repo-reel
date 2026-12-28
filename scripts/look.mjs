// Look at the reel at exact seconds: one picture, snaps/look.jpg, replaced on every call (no frames left behind).
// Usage: node look.mjs <projectDir> <1.2,3.4,...> [--wide]   (--wide: 810 px frames instead of 400, for small details)
// Shows what is built now; run build-scenes.cjs first when a scene changed.
import fs from "node:fs";
import path from "node:path";
import { projectDir, hf, ok, fail } from "./_common.mjs";
import { sheet } from "./peek.mjs";

delete process.env.GEMINI_API_KEY; // snapshot would send frames to Gemini; everything stays local
const a = process.argv.slice(2), wide = a.includes("--wide"), [d, at] = a.filter((x) => !x.startsWith("--"));
if (!/^[\d.]+(,[\d.]+)*$/.test(at || "")) fail("usage: node look.mjs <projectDir> <1.2,3.4,...> [--wide]");
const dir = projectDir(d), T = path.join(dir, "snaps/_look"), out = path.join(dir, "snaps/look.jpg");
fs.rmSync(T, { recursive: true, force: true });
fs.mkdirSync(T, { recursive: true });
const r = hf(["snapshot", "--at", at, "--no-end", "--timeout=30000", "-o", "snaps/_look"], { cwd: dir, capture: true, allowFail: true });
const items = fs.readdirSync(T).map((f) => ({ f, m: f.match(/-at-([\d.]+)s\.png$/) })).filter((x) => x.m)
  .map((x) => ({ file: path.join(T, x.f), label: `${x.m[1]} s`, t: +x.m[1] })).sort((x, y) => x.t - y.t);
if (items.length) await sheet(items, out, { cols: wide ? 2 : 4, tw: wide ? 810 : 400, dims: false });
fs.rmSync(T, { recursive: true, force: true });
if (!items.length) fail(`no frames came back\n${(r.stderr || r.stdout || "").slice(-1500)}`);
ok(`${items.length} frame(s): look at ${out}`);
