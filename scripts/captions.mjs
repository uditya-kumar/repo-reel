// Step 7a. Karaoke captions (DESIGN.md section 8; the /explainer-reel caption system in the reel's brand lime, adopted
// in the BatteryHub reel, 2026-11-22). Usage: node captions.mjs <projectDir>
// No plate: bold Inter words float in the caption band. Each word blurs in on its spoken word, the newest word is
// bold white and earlier words drop to muted grey, and one keyword per sentence gets a Figma-style selection box
// (lime outline, a soft lime tint, two round lime handles). Groups break at , . ? ! ; : or a pause > captions.pause,
// then split into the fewest balanced groups that fit maxWords / maxChars; a group longer than lineBreakChars wraps
// to two lines. Each group stays up until the next one starts and blurs out just before it.
// script/reel.json -> "captions" overrides config.json for one reel; its "keywords": [{ "word": "taskbar.", "nth": 0 }]
// (the spoken word(s) as written in the script, punctuation included or not; nth = which occurrence) get the boxes.
// Each keyword may carry its own box colour: { "word": "cache", "col": "#8b7cf6" } (the concept's identity colour from
// the direction brief); without one the box is captions.box (dark ground) or captions.boxLight (light ground).
// Captions follow the ground: build-scenes.cjs writes assets/js/caption-theme.js (window.__capTheme.light = the
// absolute time spans a scene declared as a light ground, its capLight), and over those spans the words use
// inkLight / mutedLight instead of ink / muted, changing colour on the frame the ground changes.
// "starts": [0, 3.2, 5.2, ...] (reel seconds) sets the groups by hand, one per start: use it when the storyboard already
// groups the captions its own way, so the reel shows the same groups (WORKFLOW.md 6.0).
// Writes compositions/captions.html (and an empty caption-theme.js when the project has none yet).
import fs from "node:fs";
import path from "node:path";
import { CFG, projectDir, need, rd, ok, fail } from "./_common.mjs";

const dir = projectDir(process.argv[2]);
const words = rd(need(path.join(dir, "assets/audio/words.json"), "run align.mjs first"));
const { total: TOTAL } = rd(need(path.join(dir, "script/timing.json"), "run timing.mjs first"));
const REEL = path.join(dir, "script/reel.json");
const C = { ...CFG.captions, ...((fs.existsSync(REEL) && rd(REEL).captions) || {}) };
const keywords = C.keywords || [];
const key = (w) => String(w).toLowerCase().replace(/[^a-z0-9]/g, "");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// keyword spans (consecutive words) -> Map(firstWordIndex -> {from, to})
const spans = new Map(), missing = [];
for (const kw of keywords) {
  const parts = String(kw.word).trim().split(/\s+/).map(key);
  let seen = 0, hit = -1;
  for (let i = 0; i + parts.length <= words.length; i++) {
    if (parts.every((p, j) => key(words[i + j].text) === p)) { if (seen === (kw.nth || 0)) { hit = i; break; } seen++; }
  }
  if (hit < 0) missing.push(kw.word); else spans.set(hit, { from: hit, to: hit + parts.length - 1, col: kw.col || null });
}
if (missing.length) fail(`caption keyword(s) not in the voice: ${missing.join(", ")} (reel.json -> captions.keywords; spell them as script/cues.md shows)`);

// units (a keyword span is one unbreakable unit) -> phrases -> balanced groups
const units = [];
for (let i = 0; i < words.length;) {
  const s = spans.get(i), to = s ? s.to : i;
  units.push({ from: i, to, kw: s || null, chars: words.slice(i, to + 1).map((w) => w.text).join(" ").length });
  i = to + 1;
}
const phrases = []; let cur = [];
units.forEach((u, k) => {
  cur.push(u);
  const last = words[u.to], next = units[k + 1] ? words[units[k + 1].from] : null;
  if (!next || /[,.?!;:]$/.test(last.text) || next.start - last.end > C.pause) { phrases.push(cur); cur = []; }
});
const nWords = (us) => us.reduce((a, u) => a + u.to - u.from + 1, 0);
const nChars = (us) => us.reduce((a, u) => a + u.chars, 0) + Math.max(0, us.length - 1);
const out = [];
if (C.starts) {
  const at = [...C.starts].sort((a, b) => a - b), of = (u) => at.filter((t) => t <= words[u.from].start + 0.02).length;
  units.forEach((u, i) => { if (!i || of(u) !== of(units[i - 1])) out.push([]); out[out.length - 1].push(u); });
} else for (const ph of phrases) {
  let k = 1;
  while (k < ph.length && (Math.ceil(nWords(ph) / k) > C.maxWords || nChars(ph) / k > C.maxChars)) k++;
  const target = nChars(ph) / k; let g = [];
  ph.forEach((u) => {
    const next = [...g, u];
    if (g.length && (nChars(next) > target * 1.15 || nWords(next) > C.maxWords || nChars(next) > C.maxChars)) { out.push(g); g = []; }
    g.push(u);
  });
  if (g.length) out.push(g);
}
const G = out.map((us) => {
  const idx = []; us.forEach((u) => { for (let i = u.from; i <= u.to; i++) idx.push(i); });
  const text = idx.map((i) => words[i].text).join(" ");
  let br = -1;   // unit index after which the line breaks
  if (text.length > C.lineBreakChars && us.length >= 2) {
    let best = Infinity;
    for (let b = 0; b < us.length - 1; b++) {
      const a = nChars(us.slice(0, b + 1)), c = nChars(us.slice(b + 1));
      const d = Math.abs(a - c) + (c < a ? 0 : 0.5);   // a slight preference for a shorter first line
      if (d < best) { best = d; br = b; }
    }
  }
  return { units: us, idx, br, text, start: words[idx[0]].start };
});
G.forEach((g, i) => { const prev = i ? G[i - 1].start : 0; g.start = Math.max(i === 0 ? 0 : prev + 0.05, Math.round((g.start - 0.05) * 100) / 100); });
G.forEach((g, i) => { g.end = i < G.length - 1 ? G[i + 1].start : TOTAL; });
// the selection box lands just after the keyword's last word starts
const kwTime = (u) => Math.round((words[u.to].start + 0.05) * 100) / 100;

const cap = G.map((g, gi) => {
  let inner = "";
  g.units.forEach((u, ui) => {
    const span = (i, extra = "") => `<span class="w${extra}" data-t="${words[i].start.toFixed(2)}">${esc(words[i].text)}</span>`;
    const sp = ui < g.units.length - 1 && ui !== g.br ? " " : "";
    if (u.kw) {
      const ws = []; for (let i = u.from; i <= u.to; i++) ws.push(span(i, " kwd"));
      inner += `<span class="k" data-t="${kwTime(u).toFixed(2)}"${u.kw.col ? ` data-col="${esc(u.kw.col)}"` : ""}>${ws.join('<span class="sp"> </span>')}<span class="sel"><span class="hd tl"></span><span class="hd br"></span></span></span>${sp}`;
    } else inner += span(u.from) + sp;
    if (ui === g.br) inner += "<br />";
  });
  // data-s / data-d (not data-start / data-duration): the groups are timed by the layer's timeline, not as clips
  return `      <div id="cap-g${gi}" class="cg" data-s="${g.start.toFixed(2)}" data-d="${(g.end - g.start).toFixed(2)}">${inner}</div>`;
});

const doc = `<template>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
  <script src="assets/js/caption-theme.js"></script>
  <style>
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter-var.woff2") format("woff2"); font-weight: 100 900; }
    #root { position: absolute; inset: 0; pointer-events: none; }
    .cg { position: absolute; left: 0; top: ${C.top}px; width: 1080px; text-align: center; font-family: "Inter", sans-serif;
      font-size: ${C.size}px; line-height: 1.14; letter-spacing: -0.015em; overflow: visible; white-space: nowrap; }
    .w { display: inline-block; font-weight: 700; opacity: 0; white-space: pre; color: ${C.ink}; }
    .sp { white-space: pre; }
    .k { position: relative; display: inline-block; isolation: isolate; }
    .sel { position: absolute; left: -12px; right: -12px; top: 4px; bottom: -2px; border: 3px solid ${C.box}; background: ${C.boxFill}; z-index: 0; opacity: 0; }
    .k > .w, .k > .sp { position: relative; z-index: 1; }
    .hd { position: absolute; width: 18px; height: 18px; border-radius: 50%; background: ${C.box}; border: 3px solid #0e0f11; }
    .hd.tl { left: -11px; top: -11px; } .hd.br { right: -11px; bottom: -11px; }
  </style>
  <div id="root" data-composition-id="captions" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
    <div id="cap-layer" class="clip" style="position:absolute;inset:0" data-start="0" data-duration="${TOTAL}" data-track-index="1">
${cap.join("\n")}
    </div>
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
      const gs = document.querySelectorAll("#root .cg");
      // the ground under the captions: light spans [[t0, t1], ...] in reel seconds (caption-theme.js, from the scenes)
      const LIGHT = ((window.__capTheme || {}).light || []).slice().sort((a, b) => a[0] - b[0]);
      const isLight = (t) => LIGHT.some((s) => t >= s[0] - 0.001 && t < s[1] - 0.001);
      const INK = (t) => (isLight(t) ? "${C.inkLight || "#15171d"}" : "${C.ink}");
      const MUTED = (t) => (isLight(t) ? "${C.mutedLight || "#6b6f7a"}" : "${C.muted}");
      const EDGES = LIGHT.flatMap((s) => [s[0], s[1]]);
      gs.forEach((g, gi) => {
        const end = parseFloat(g.dataset.s) + parseFloat(g.dataset.d);
        const ws = Array.from(g.querySelectorAll(".w"));
        // every tween lands before the group's exit starts (end - 0.08), so none of them tails over it
        const fit = (t, d) => Math.max(0.04, Math.min(d, end - 0.085 - t));
        const mute = [];
        ws.forEach((w, i) => {
          const t = parseFloat(w.dataset.t);
          w.style.color = INK(t);
          tl.fromTo(w, { opacity: 0, filter: "blur(12px)", y: 8 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: fit(t, 0.16), ease: "expo.out" }, t);
          // the newest word is bold white; earlier words drop to muted regular (keywords keep their weight)
          const next = ws.slice(i + 1).find((x) => parseFloat(x.dataset.t) > t);
          if (next && !w.classList.contains("kwd")) {
            const nt = Math.max(parseFloat(next.dataset.t), t + fit(t, 0.16));
            tl.to(w, { color: MUTED(nt), fontWeight: 450, duration: fit(nt, 0.14), ease: "power2.out" }, nt);
            mute[i] = nt;
          }
        });
        // a ground change while this group is up: every word already shown takes the new ground's ink (or muted)
        EDGES.filter((b) => b > parseFloat(g.dataset.s) + 0.02 && b < end - 0.1).forEach((b) => ws.forEach((w, i) => {
          if (parseFloat(w.dataset.t) > b) return;
          tl.to(w, { color: mute[i] != null && mute[i] <= b ? MUTED(b + 0.01) : INK(b + 0.01), duration: 0.1, ease: "none" }, b);
        }));
        g.querySelectorAll(".k").forEach((k) => {
          const t = parseFloat(k.dataset.t), sel = k.querySelector(".sel");
          // the box takes the keyword's own colour (its concept's identity colour), else the ground's default
          const col = k.dataset.col || (isLight(t) ? "${C.boxLight || "#5f7d00"}" : "${C.box}");
          sel.style.borderColor = col;
          sel.style.background = k.dataset.col || isLight(t) ? "color-mix(in srgb, " + col + " 16%, transparent)" : "${C.boxFill}";
          sel.querySelectorAll(".hd").forEach((h) => { h.style.background = col; h.style.borderColor = isLight(t) ? "${C.paperLight || "#f6f6f3"}" : "${C.paper || "#0e0f11"}"; });
          tl.fromTo(sel, { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: fit(t, 0.22), ease: "back.out(1.6)" }, t);
          tl.fromTo(sel.querySelectorAll(".hd"), { scale: 0 }, { scale: 1, duration: fit(t + 0.13, 0.2), ease: "back.out(2)", stagger: 0.05 }, t + 0.08);
        });
        if (gi < gs.length - 1) {
          tl.to(g.querySelectorAll(".w, .sel"), { opacity: 0, filter: "blur(6px)", duration: 0.08, ease: "power2.in" }, end - 0.08);
          tl.set(g, { opacity: 0, visibility: "hidden" }, end);
        }
      });
      tl.set({}, {}, ${TOTAL});
      window.__timelines["captions"] = tl;
    })();
  </script>
</template>
`;
fs.mkdirSync(path.join(dir, "compositions"), { recursive: true });
fs.writeFileSync(path.join(dir, "compositions/captions.html"), doc);
{ // the theme file must exist before the first build (build-scenes.cjs rewrites it from the scenes' capLight)
  const tf = path.join(dir, "assets/js/caption-theme.js");
  if (!fs.existsSync(tf)) { fs.mkdirSync(path.dirname(tf), { recursive: true }); fs.writeFileSync(tf, "window.__capTheme = { light: [] };\n"); }
}
ok(`captions.html: ${G.length} groups, ${spans.size} keyword box(es), top ${C.top}px, ${C.size}px`);
if (!keywords.length) console.log(`⚠ no caption keywords: add one per line in script/reel.json -> "captions": { "keywords": [{ "word": "..." }] } (DESIGN.md 8), then re-run captions`);
const long = G.filter((g) => g.text.length > C.maxChars);
if (long.length) console.log(`⚠ groups wider than ${C.maxChars} characters (check they fit the frame): ${long.map((g) => g.text).join(" | ")}`);
console.log(`  widest group: ${Math.max(...G.map((g) => g.text.length))} characters (max ${C.maxChars}, ${C.maxWords} words, 2 lines over ${C.lineBreakChars})`);
