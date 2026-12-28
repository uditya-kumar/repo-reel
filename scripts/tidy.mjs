// Keep a reel project lean: remove what has done its job. Touches only the given project.
// Usage: node tidy.mjs <projectDir> [--final] [--dry]
//   (no flag)  end of a phase: capture peeks, raw page captures, one-off looks, HyperFrames' own snapshot copies
//   --final    after the thumbnail, before the render commands: also the review pictures (snaps/, storyboard sheets),
//              Studio's caches, the capture lists, and logos, icons and _src- images that no scene, storyboard or cover uses
//   --dry      only list
// Everything it removes can be made again by its script. Other unused assets (your own files) are listed, never removed.
// (Not `hyperframes clean --snapshots`: that one sweeps every project it knows, finished reels too.)
import fs from "node:fs";
import path from "node:path";
import { projectDir, ok, warn, fail } from "./_common.mjs";

const a = process.argv.slice(2), FINAL = a.includes("--final"), DRY = a.includes("--dry");
const arg = a.find((x) => !x.startsWith("--"));
if (!arg) fail("usage: node tidy.mjs <projectDir> [--final] [--dry]");
const dir = projectDir(arg), P = (...x) => path.join(dir, ...x), rel = (f) => path.relative(dir, f).replace(/\\/g, "/");
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : [])) : []);
const size = (f) => (fs.statSync(f).isDirectory() ? walk(f).reduce((n, x) => n + fs.statSync(x).size, 0) : fs.statSync(f).size);
const mb = (n) => (n / 1048576).toFixed(1) + " MB";
let freed = 0;
const drop = (f) => {
  if (!fs.existsSync(f)) return;
  const n = size(f);
  try { if (!DRY) fs.rmSync(f, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); freed += n; console.log(`  ${DRY ? "would remove" : "removed"} ${rel(f)} (${mb(n)})`); }
  catch (e) { warn(`${rel(f)} is in use, left in place (${e.code})`); }
};
const named = (d, re) => walk(P(d)).filter((f) => re.test(path.basename(f)));

[...named("research", /^_peek/), ...named("assets/shots", /^_raw-/), P("snaps/look.jpg"), P(".hyperframes/artifacts")].forEach(drop);

if (FINAL) {
  const built = walk(P("compositions/scenes"));
  if (!built.length) fail("--final is for a finished reel: compositions/scenes is empty");
  // every file that can name an asset: the built reel, its sources, the storyboard page (names resolved), the cover
  const text = [P("index.html"), ...walk(P("compositions")), ...walk(P("scripts")), ...walk(P("storyboard")), P("thumbnail/template.txt"), ...named("thumbnail", /\.c?js$/)]
    .filter((f) => fs.existsSync(f) && /\.(html?|c?js|mjs|txt)$/.test(f)).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const unused = walk(P("assets")).filter((f) => !/^assets\/(audio|js|fonts)\//.test(rel(f)) && !text.includes(path.basename(f)));
  const ours = (f) => /^assets\/(logos|icons)\//.test(rel(f)) || /^_src-/.test(path.basename(f));
  unused.filter(ours).forEach(drop);
  const rest = unused.filter((f) => !ours(f));
  if (rest.length) warn(`not used by the reel, storyboard or cover (left in place; ask the user before removing):\n${rest.map((f) => `    ${rel(f)} (${mb(size(f))})`).join("\n")}`);
  [P("snaps"), ...named("storyboard", /^_(sheet|frame)/), P(".thumbnails"), P(".waveform-cache"), P(".hyperframes/preview"), P("research/images.json"), P("research/crops.json")].forEach(drop);
}
// folders left empty
const empty = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && !e.name.startsWith(".")) empty(path.join(d, e.name)); if (d !== dir && d !== P("script") && !fs.readdirSync(d).length) fs.rmdirSync(d); };
if (!DRY) empty(dir);
ok(`${DRY ? "would free" : "freed"} ${mb(freed)}; the project is ${mb(size(dir) - (DRY ? freed : 0))}`);
