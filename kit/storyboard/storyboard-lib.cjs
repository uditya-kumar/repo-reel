// The storyboard page and its frames (workflow/2-storyboard.md). Used by make-storyboard.cjs; don't edit per reel.
//   const B = require("./storyboard-lib.cjs");
//   B            every drawing piece of scripts/lib/art.cjs, plus L (reel-lib), M (lit.cjs), light(colours) (light.cjs)
//   B.cta(state) the kit's fixed CTA, "before" or "after" the click
//   B.book({ title, lead, SC, GROUNDS, DEFS, CSS }) -> { FRAMES, GROUNDS, DEFS, CSS, write() }
// Scene times, captions, voice and hits are read from the project, so a frame only says what is drawn:
//   SC = [{ id: "hook", join: "what carries the cut into the next scene",
//           f: [{ t: 1.8, hits: ["H03"], title, what, sfx, art: "<html>", arrows: ["M540 420V486"] }] }]
// t = reel seconds. Pink arrows are notes on the page only. The page is storyboard.htm, never .html: HyperFrames lints
// every .html in a project as a video.
const fs = require("fs"), path = require("path");
const L = require("../scripts/lib/reel-lib.cjs"), A = require("../scripts/lib/art.cjs"), board = require("../scripts/lib/board.cjs");
const { esc, svg } = A, LIME = L.T.lime, INK = L.T.ink, PINK = "#FF5FA2";
const P = path.join(__dirname, ".."), has = (f) => fs.existsSync(path.join(P, f));
const json = (f) => JSON.parse(fs.readFileSync(path.join(P, f), "utf8"));
const TM = json("script/timing.json"), WORDS = json("assets/audio/words.json"), HITS = has("script/hits.json") ? json("script/hits.json").hits : [];

// ---------- the captions at a reel second: the built karaoke captions, with their real groups, lines and boxes ----------
const CAPS = has("compositions/captions.html") ? fs.readFileSync(path.join(P, "compositions/captions.html"), "utf8") : "";
const GROUPS = [...CAPS.matchAll(/class="cg" data-s="([\d.]+)"[^>]*>(.*)<\/div>/g)].map((m) => ({ s: +m[1], html: m[2] }));
const inks = (n) => { const m = CAPS.match(new RegExp(`const ${n} = \\(t\\) => \\(isLight\\(t\\) \\? "([^"]+)" : "([^"]+)"`)); return m ? [m[1], m[2]] : null; };
const NEW = inks("INK") || ["#15171d", "#ffffff"], OLD = inks("MUTED") || ["#6b6f7a", "#6e6e6e"], EPS = 0.02;
function caption(t, light) {
  const g = GROUPS.filter((x) => x.s <= t + EPS).pop();
  if (!g) return "";
  const ts = [...g.html.matchAll(/class="w[^"]*" data-t="([\d.]+)"/g)].map((m) => +m[1]).filter((x) => x <= t + EPS), last = Math.max(...ts, -1), k = light ? 0 : 1;
  return `<div class="cap">` + g.html
    .replace(/class="k" data-t="([\d.]+)"(?: data-col="([^"]*)")?/g, (m, at, col) => `class="k" style="--c:${col || (light ? "#5f7d00" : LIME)};--on:${+at <= t + EPS ? 1 : 0}"`)
    .replace(/class="w( kwd)?" data-t="([\d.]+)"/g, (m, kw, at) => `class="w" style="${+at > t + EPS ? "opacity:0;" : ""}color:${kw || +at === last ? NEW[k] : OLD[k]};font-weight:${kw || +at === last ? 700 : 450}"`) + `</div>`;
}
const CAPCSS = `.sb .cap{position:absolute;left:0;top:1392px;width:1080px;text-align:center;font-size:72px;line-height:1.14;letter-spacing:-.015em;white-space:nowrap}.sb .cap .w{display:inline-block;white-space:pre}.sb .cap .k{position:relative;display:inline-block}` +
  `.sb .cap .sel{position:absolute;left:-12px;right:-12px;top:4px;bottom:-2px;border:3px solid var(--c);background:color-mix(in srgb,var(--c) 18%,transparent);opacity:var(--on)}.sb .cap .hd{position:absolute;width:18px;height:18px;border-radius:50%;background:var(--c);border:3px solid #0e0f11}.sb .cap .tl{left:-14px;top:-14px}.sb .cap .br{right:-14px;bottom:-14px}`;

// ---------- the fixed CTA ----------
const cta = (state = "after") => {
  const reel = json("script/reel.json"), last = TM.scenes[TM.scenes.length - 1], own = WORDS.filter((w) => w.line === last.line);
  return L.ctaArt("", { ...(reel.cta || {}), kw: L.ctaKey({ id: last.id, words: own }, reel.cta || {}), state, shot: "../assets/shots/repo-header.png" });
};

// ---------- the book: frames for the scenes and compare.mjs, and the page for people ----------
function book(o) {
  const GROUNDS = o.GROUNDS && o.GROUNDS.length ? o.GROUNDS : [{ from: 0, css: A.GROUND.dark() }], errs = [];
  const ground = (t) => GROUNDS.filter((g) => g.from <= t + 0.001).pop() || GROUNDS[0];
  const scenes = o.SC.map((s) => {
    const m = TM.scenes.find((x) => x.line === s.id || x.id === s.id);
    if (!m) throw new Error(`storyboard: no scene "${s.id}" in timing.json (${TM.scenes.map((x) => x.line).join(", ")})`);
    s.f.forEach((f) => { if (typeof f.t !== "number" || f.t < m.start - 0.001 || f.t >= m.start + m.dur) errs.push(`${s.id}: frame at ${f.t} s is outside the scene (${m.start}-${+(m.start + m.dur).toFixed(2)} s)`); });
    return { ...s, n: m.n, a: m.start, b: +(m.start + m.dur).toFixed(3) };
  });
  const FRAMES = scenes.flatMap((s) => s.f.map((f) => ({ t: f.t, html: f.art + caption(f.t, ground(f.t).light) })));
  const out = { FRAMES, GROUNDS, DEFS: o.DEFS || "", CSS: CAPCSS + (o.CSS || "") };
  // problems the page can't show: hits nobody drew, frames outside their scene
  out.write = () => {
    const used = new Set(scenes.flatMap((s) => s.f.flatMap((f) => f.hits || []))), lost = HITS.filter((h) => !used.has(h.id)).map((h) => h.id);
    fs.writeFileSync(path.join(__dirname, "storyboard.htm"), page(o, scenes, out, ground));
    if (lost.length) errs.push(`hits of the direction in no frame: ${lost.join(", ")}`);
    console.log(`storyboard.htm: ${FRAMES.length} frames, ${scenes.length}/${TM.scenes.length} scenes, ${used.size}/${HITS.length} hits`);
    errs.forEach((e) => console.log(`! ${e}`));
  };
  return out;
}

const ann = (ds) => svg(ds.map((d) => `<path d="${d}" fill="none" stroke="${PINK}" stroke-width="7" stroke-dasharray="20 13" stroke-linecap="round" marker-end="url(#sb-ah)"/>`).join(""), "z-index:9");
function page(o, scenes, book, ground) {
  const pct = (t) => (t / TM.total * 100).toFixed(3), said = (a, b) => WORDS.filter((w) => w.start >= a - EPS && w.start < b - EPS).map((w) => w.text);
  const shot = (f) => { const g = ground(f.t), w = said(-1, f.t + 2 * EPS).pop() || "";
    return `<figure class="shot" data-t="${f.t}"><button class="fi" aria-label="Enlarge: ${esc(f.title || f.t)}"><div class="sc" style="background:${g.css.replace(/"/g, "'")}"><div class="sb">${f.art}${caption(f.t, g.light)}${f.arrows ? ann(f.arrows) : ""}</div></div></button>` +
      `<figcaption><div class="m"><b>${f.t.toFixed(2)} s</b><span>“${esc(w.replace(/"/g, ""))}”</span></div><h3>${f.title || ""}</h3><p>${f.what || ""}</p>${f.sfx ? `<p class="sfx">Sound: ${f.sfx}</p>` : ""}` +
      ((f.hits || []).length ? `<details><summary>${f.hits.join(", ")}</summary>${f.hits.map((id) => { const h = HITS.find((x) => x.id === id); return h ? `<p><b>${h.id} · ${(+h.t).toFixed(2)} s · ${esc(h.element)}</b><br>${esc(h.move)}: ${esc(h.spec)}</p>` : `<p>${id}: not in hits.json</p>`; }).join("")}</details>` : "") + `</figcaption></figure>`; };
  const cards = scenes.map((s, i) => `<section><header><h2>${s.n}. ${s.name || s.id}</h2><span>${s.a.toFixed(2)}–${s.b.toFixed(2)} s</span><q>${esc(said(s.a, s.b).join(" "))}</q></header><div class="rowx">${s.f.map(shot).join("")}</div>${s.join ? `<p class="join"><b>Into ${scenes[i + 1] ? scenes[i + 1].name || scenes[i + 1].id : "the end"}</b> ${s.join}</p>` : ""}</section>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)} storyboard</title><style>${L.CSS.split("assets/fonts/").join("../assets/fonts/")}
*{box-sizing:border-box}${board.css(book)}body{margin:0;background:#08090a;color:${INK};font:16px/1.5 Inter,system-ui,sans-serif}
main{max-width:1760px;margin:auto;padding:36px 32px 80px}h1{font-size:34px;margin:0 0 6px;letter-spacing:-.02em}.lead{max-width:76ch;margin:0;color:#c4c5c4}.key{margin:14px 0 0;color:#a5a7ab;font-size:14px}.key b{color:${PINK}}
.bar{position:sticky;top:0;z-index:20;background:#08090a;padding:14px 0 12px;margin-top:18px;border-bottom:1px solid #2c2d31;display:flex;gap:18px;align-items:center}
#play{font:600 15px Inter,sans-serif;background:${LIME};color:#0E0F11;border:0;border-radius:8px;padding:10px 16px;cursor:pointer;white-space:nowrap;min-width:122px}#now{font-variant-numeric:tabular-nums;width:62px;color:#c4c5c4}
.tl{position:relative;flex:1;height:58px;cursor:pointer}.tl>i{position:absolute;bottom:18px;width:4px;margin-left:-2px;border-radius:2px;background:#7d8088}.tl>i.e4,.tl>i.e5{background:${INK}}.tl span{position:absolute;bottom:0;font-size:11px;color:#a5a7ab;border-left:1px solid #4a4c51;padding-left:5px;height:14px;line-height:14px;white-space:nowrap}#head{position:absolute;top:0;bottom:16px;width:2px;background:${LIME};left:0}
section{margin-top:40px}section header{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline;margin-bottom:16px}h2{font-size:23px;margin:0}header span{color:#a5a7ab;font-variant-numeric:tabular-nums}q{font-size:18px;color:#d6d5d0}
.rowx{display:flex;flex-wrap:wrap;gap:26px 22px}.shot{--k:.242;margin:0;width:calc(1080px*var(--k));scroll-margin:110px 0 40px}.shot.big{--k:.5}
.fi{display:block;position:relative;width:calc(1080px*var(--k));height:calc(1920px*var(--k));overflow:hidden;padding:0;border:0;background:none;border-radius:8px;cursor:zoom-in;outline:1px solid #34363b;color:inherit;font:inherit;text-align:left}.big .fi{cursor:zoom-out}.fi:focus-visible,.on .fi{outline:4px solid ${LIME}}
.sc{position:absolute;left:0;top:0;width:1080px;height:1920px;transform:scale(var(--k));transform-origin:0 0;overflow:hidden}
figcaption{padding-top:10px;font-size:14px;line-height:1.45}.m{display:flex;gap:10px;color:#a5a7ab;font-variant-numeric:tabular-nums}.m b{color:${LIME}}h3{font-size:16px;margin:3px 0 4px}figcaption p{margin:0 0 6px;color:#c4c5c4}.sfx{color:#a5a7ab!important}summary{cursor:pointer;color:#a5a7ab}details p{margin-top:6px;font-size:13px;overflow-wrap:anywhere}
.join{margin:20px 0 0;padding:10px 0;border-top:1px solid #2c2d31;color:#c4c5c4}.join b{margin-right:10px;color:${INK}}@media(max-width:640px){main{padding:24px 16px}.shot{width:100%}.shot,.shot.big{--k:.3}.tl span{display:none}}
</style></head><body>${book.DEFS}<svg width="0" height="0" style="position:absolute"><defs><marker id="sb-ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${PINK}"/></marker></defs></svg>
<main><h1>${esc(o.title)} storyboard</h1><p class="lead">${o.lead || ""}</p><p class="key"><b>Pink arrows</b> show motion and are never in the video. Click a frame to enlarge it.${HITS.length ? " Open the H-numbers for the exact moves." : ""}</p>
<div class="bar"><button id="play">Play voice</button><span id="now">0.00 s</span><div class="tl" id="tl">${HITS.map((h) => `<i class="e${h.E || 2}" title="${h.id} ${esc(h.element)}" style="left:${pct(h.t)}%;height:${(h.E || 2) * 8}px"></i>`).join("")}${TM.scenes.map((s) => `<span style="left:${pct(s.start)}%">${s.line}</span>`).join("")}<div id="head"></div></div></div>
${cards}</main><audio id="au" src="../assets/audio/narration.wav" preload="metadata"></audio>
<script>const au=document.getElementById("au"),pl=document.getElementById("play"),sh=[...document.querySelectorAll(".shot")];let cur=null;
const at=(t)=>{document.getElementById("now").textContent=t.toFixed(2)+" s";document.getElementById("head").style.left=t/${TM.total}*100+"%";let k=sh[0];for(const s of sh)if(+s.dataset.t<=t+.03)k=s;if(k!==cur){cur&&cur.classList.remove("on");k.classList.add("on");cur=k;k.scrollIntoView({block:"nearest"})}};
const loop=()=>{at(au.currentTime);if(!au.paused)requestAnimationFrame(loop)};
pl.onclick=()=>au.paused?au.play():au.pause();au.onplay=()=>{pl.textContent="Pause voice";loop()};au.onpause=()=>{pl.textContent="Play voice"};
document.getElementById("tl").onclick=(e)=>{const r=e.currentTarget.getBoundingClientRect(),t=Math.min((e.clientX-r.left)/r.width*${TM.total},au.duration||${TM.total});au.currentTime=t;at(t)};
sh.forEach(s=>s.querySelector(".fi").onclick=()=>s.classList.toggle("big"));</script></body></html>`;
}

module.exports = { ...A, L, M: require("../scripts/lib/lit.cjs")(L), light: (colours) => require("../scripts/lib/light.cjs")(L, colours), caption, cta, book, TM, WORDS, HITS };
