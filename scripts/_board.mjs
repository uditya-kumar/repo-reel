// The storyboard's frames as pictures, for storyboard.mjs and compare.mjs: each FRAMES entry of
// storyboard/make-storyboard.cjs drawn alone on its ground at 1080 x 1920, without the pink notes.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { fail } from "./_common.mjs";
import { browser } from "./_cdp.mjs";

export function loadBoard(dir) {
  const file = path.join(dir, "scripts/lib/board.cjs");
  if (!fs.existsSync(file)) fail("no scripts/lib/board.cjs in this project (made before the storyboard loader): copy it from the skill's kit/");
  const req = createRequire(file), board = req(file), SB = board.load();
  if (!SB) fail(`no storyboard frames yet: ${board.HOW}`);
  return { board, SB, L: req("./reel-lib.cjs") };
}
// "--at 1.8,2.3" -> the frames nearest those reel seconds
export const nearest = (all, at) => { const want = at.split(",").map(Number); return all.filter((f) => want.some((w) => all.every((g) => Math.abs(g.t - w) >= Math.abs(f.t - w)))); };

// problems the eye misses on a small sheet: small text, text outside the field (captions left out)
const AUDIT = `() => {
  const out = [], w = document.createTreeWalker(document.querySelector(".sb"), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, s = n.textContent.trim(), e = n.parentElement;
    if (!s || e.closest(".cap,.cta-art,style,[data-small-ok]")) continue;
    let op = 1; for (let x = e; x; x = x.parentElement) op *= +getComputedStyle(x).opacity;
    if (op < 0.2) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    const m = e.getScreenCTM && e.getScreenCTM(), k = m ? Math.hypot(m.a, m.b) : e.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth : 1, px = parseFloat(getComputedStyle(e).fontSize) * k, q = '"' + s.slice(0, 40) + '"';
    if (px < 25.5) out.push([q, Math.round(px) + " px, under 26"]);
    if (b.left < 39 || b.right > 1041 || b.top < 169 || b.bottom > 1311) out.push([q, "outside x 40-1040, y 170-1310 (" + [b.left, b.top, b.right, b.bottom].map(Math.round).join(", ") + ")"]);
  }
  return out;
}`;

// draws frames to outOf(i); resolves to [{ t, bad: [images not loaded], text: [[what, problem]] }]
export async function drawFrames(dir, { board, SB, L }, frames, outOf, { audit = false } = {}) {
  const res = [], todo = frames.map((f, i) => [f, i]);
  const worker = async (n) => {
    const page = path.join(dir, `storyboard/_frame${n}.htm`), br = await browser();   // .htm: Studio lints every .html
    try {
      await br.emulate({ w: 1080, h: 1920, dpr: 1 });
      for (let job; (job = todo.shift());) {
        const [f, i] = job, g = (SB.GROUNDS || []).filter((x) => x.from <= f.t + 0.001).pop();
        fs.writeFileSync(page, `<!doctype html><html><head><meta charset="utf-8"><base href="../"><style>${L.CSS}body{margin:0;background:${g ? g.css : L.T.paper};width:1080px;height:1920px;overflow:hidden}${board.css(SB)}</style></head><body>${board.assets(SB.DEFS || "")}<div class="sb">${board.assets(f.html)}</div></body></html>`);
        await br.goto(pathToFileURL(page).href, 50);
        const bad = await br.eval(`async () => { await document.fonts.ready; const im = [...document.images]; await Promise.all(im.map((i) => i.decode().catch(() => {}))); return im.filter((i) => !i.naturalWidth).map((i) => (i.getAttribute("src") || "").slice(0, 80)); }`);
        res[i] = { t: f.t, bad, text: audit ? await br.eval(AUDIT) : [] };
        const out = outOf(i);
        await br.shot(out, /\.jpe?g$/.test(out) ? { format: "jpeg", quality: 88 } : {});
      }
    } finally { await br.close(); fs.rmSync(page, { force: true }); }
  };
  await Promise.all(Array.from({ length: Math.min(3, Math.ceil(frames.length / 4)) }, (_, n) => worker(n)));
  return res;
}
