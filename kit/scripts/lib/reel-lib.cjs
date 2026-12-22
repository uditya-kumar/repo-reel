// repo-reel scene library: every iso object, helper and the scene shell, the v4 motion layer (custom eases,
// match-cut handoffs, morph frames, kinetic type, trims, pulses, motion blur), crafted objects drawn with the Anatomy
// geometry kit (selector, board; see anat.cjs), the v5 implode-to-a-seed cut and frame chrome, and the move-list
// helpers (DESIGN.md 0.2: whipOff, pushIn, scaleDive; the other helpers' defaults are the move list's timings).
// Scene files in scripts/scenes/ receive this as `L`. Geometry uses assets/js/iso.js; colours come only from T.
const fs = require("fs");
const path = require("path");
global.window = global.window || {};
eval(fs.readFileSync(path.join(__dirname, "../../assets/js/iso.js"), "utf8"));
const { T, C, S, make, tube, arrow, leader, check } = window.ISO;

const r1 = (n) => Math.round(n * 10) / 10;
const txt = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-family="Inter" font-size="${o.size || 30}" font-weight="${o.w || 400}" fill="${o.fill || T.ink}" text-anchor="${o.a || "start"}" letter-spacing="${o.ls == null ? "0.04em" : o.ls}">${s}</text>`;
// ids: #id (svg g) · starts: visible (static text; use klabel to animate)
const label = (id, x, y, lines, o = {}) =>
  `<g id="${id}">${lines.map((l, i) => txt(x, y + i * 36, l, o)).join("")}</g>`;
// leader drawn on with dashoffset; arrowhead pops at the end
// ids: #id-l (line), #id-h (arrowhead) · starts: drawn; lead(id, at) brings it on from hidden, unlead(id, at) takes it off
const lead = (id, pts) => {
  const [a, b] = pts.slice(-2), ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return `<polyline id="${id}-l" class="dr" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${T.ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<g transform="translate(${b[0]} ${b[1]}) rotate(${r1(ang)})"><polygon id="${id}-h" points="0,0 -13,-6 -13,6" fill="${T.ink}"/></g>`;
};
// a tube whose two strokes draw on together
// ids: #id (g) holding two pathLength=1 paths · starts: drawn; draw(q("#id path"), at) brings it on from hidden, untrim(q("#id path"), at) retracts it
const dtube = (id, d, o) =>
  `<g id="${id}">` + tube(d, o).replace(/<path /g, `<path class="dr" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" `) + `</g>`;
// block arrow wrapped so it can wipe in from its tail
// ids: #id (g) · starts: visible; wipe("#id", at) / unwipe
const barrow = (id, x, y, len, ang, fill, o) =>
  `<g transform="translate(${x} ${y}) rotate(${ang})"><g id="${id}">${arrow(0, 0, len, 0, fill, o)}</g></g>`;
// lime packet cube centred on (0,0); moved with x/y keyframes
// ids: #id · starts: hidden (opacity 0); flow() shows and moves it
const cube = (id, s = 22) =>
  `<g id="${id}" opacity="0"><g transform="translate(0 ${s / 2})">${make(0, 0).box(-s / 2, -s / 2, 0, s, s, s, { top: T.lime, left: T.limeL, right: T.limeR, sw: 2 })}</g></g>`;
const bez = (p, t) => {
  const u = 1 - t;
  return [0, 1].map((k) => r1(u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]));
};
const bpath = (p) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`.replace(/,/g, " ").replace(/ C/, " C");
const samples = (p, a = 0, b = 1, n = 16) => Array.from({ length: n + 1 }, (_, i) => bez(p, a + ((b - a) * i) / n));
const nsv = `vector-effect="non-scaling-stroke"`;

// ---------- objects ----------
// ids: #id (g) · starts: visible; move it as one group (slide, dropIn, away)
function router(id, ox, oy, s = 1) {
  const m = make(ox, oy), w = 170 * s, d = 100 * s, h = 44 * s;
  let g = m.box(0, 0, 0, w, d, h, { top: T.g100, left: T.g300, right: T.g500 });
  g += `<g transform="${m.yFace(0, d, 0, w, h)}">` +
    [0, 1, 2].map((i) => `<circle cx="${w - 64 * s + i * 22 * s}" cy="${h / 2}" r="${5 * s}" fill="${i === 0 ? T.lime : T.hi}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>`).join("") +
    `<line x1="${18 * s}" y1="${h / 2}" x2="${70 * s}" y2="${h / 2}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/></g>`;
  g += `<g transform="${m.xFace(w, 0, 0, d, h)}">` +
    [0, 1, 2, 3].map((i) => `<line x1="${20 * s + i * 16 * s}" y1="${12 * s}" x2="${20 * s + i * 16 * s}" y2="${h - 12 * s}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>`).join("") + `</g>`;
  const ant = (x, y) => {
    const b = m.P(x, y, h), tp = [b[0], b[1] - 110 * s];
    return `<line x1="${r1(b[0])}" y1="${r1(b[1])}" x2="${r1(tp[0])}" y2="${r1(tp[1])}" stroke="${T.ink}" stroke-width="${9 * s}" stroke-linecap="round"/>` +
      `<line x1="${r1(b[0])}" y1="${r1(b[1])}" x2="${r1(tp[0])}" y2="${r1(tp[1])}" stroke="${T.g500}" stroke-width="${4 * s}" stroke-linecap="round"/>` +
      m.knob(x, y, h, 9 * s, 6 * s, T.g500);
  };
  g += ant(22 * s, 14 * s) + ant(148 * s, 14 * s);
  return `<g id="${id}">${g}</g>`;
}
// ids: #id-a0..2 (the arcs) · starts: visible
function wifiArcs(id, cx, cy) {
  const arcs = [16, 32, 48].map((r, i) => {
    const k = r * Math.SQRT1_2;
    return `<path id="${id}-a${i}" d="M${r1(cx - k)} ${r1(cy - k)} A${r} ${r} 0 0 1 ${r1(cx + k)} ${r1(cy - k)}" fill="none" stroke="${T.ink}" stroke-width="4" stroke-linecap="round"/>`;
  }).join("");
  return `<g id="${id}">${arcs}<circle cx="${cx}" cy="${cy}" r="5" fill="${T.ink}"/></g>`;
}
// ids: #id (g), signal bars #id-b0..3 · starts: visible
function phone(id, ox, oy, s = 1) {
  const m = make(ox, oy), w = 120 * s, d = 16 * s, h = 210 * s;
  let g = m.box(0, 0, 0, w, d, h, { top: T.g300, left: T.g100, right: T.g500 });
  g += `<g transform="${m.yFace(0, d, 0, w, h)}">` +
    `<rect x="${9 * s}" y="${18 * s}" width="${w - 18 * s}" height="${h - 36 * s}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>` +
    `<circle cx="${w / 2}" cy="${9 * s}" r="${2.5 * s}" fill="${T.ink}"/>` +
    [0, 1, 2, 3].map((i) => `<rect id="${id}-b${i}" x="${24 * s + i * 18 * s}" y="${h - 50 * s - (14 + i * 10) * s}" width="${11 * s}" height="${(14 + i * 10) * s}" fill="${T.ink}" stroke="${T.ink}" stroke-width="1.25" ${nsv}/>`).join("") +
    `<text x="${w / 2}" y="${70 * s}" text-anchor="middle" font-family="Inter" font-weight="600" font-size="${30 * s}" fill="${T.ink}">5G</text>` +
    `</g>`;
  return `<g id="${id}">${g}</g>`;
}
// default screen glyph (v3): two paths merging into one. Pass your own `glyph(id)` for another tool:
// screen inner area is x 12..288, y 12..178; give the drawable stroke id `${id}-gl` + pathLength="1" so draw() works.
// ids: #id-gl (the drawable stroke) · starts: drawn; draw("#id-gl", at)
const mergeGlyph = (id) =>
  `<path id="${id}-gl" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" d="M70 62 C120 62 120 95 160 95 M70 128 C120 128 120 95 160 95 L232 95" fill="none" stroke="${T.lime}" stroke-width="9" stroke-linecap="round"/>` +
  [[70, 62], [70, 128], [232, 95]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="${T.hi}" stroke="${T.ink}" stroke-width="2" ${nsv}/>`).join("");
// one input splitting to three outputs (a router / gateway: one API -> many backends)
// ids: #id-gl (the drawable stroke) · starts: drawn; draw("#id-gl", at)
const fanGlyph = (id) =>
  `<path id="${id}-gl" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" d="M70 95 L128 95 C172 95 180 52 232 52 M128 95 L232 95 M128 95 C172 95 180 138 232 138" fill="none" stroke="${T.lime}" stroke-width="9" stroke-linecap="round"/>` +
  [[70, 95], [232, 52], [232, 95], [232, 138]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="${T.hi}" stroke="${T.ink}" stroke-width="2" ${nsv}/>`).join("");
// named glyphs so reel.json can pick one: "cta": { "glyph": "fan" }
const GLYPHS = { merge: mergeGlyph, fan: fanGlyph };
// ids: #id (g), screen glyph #id-gl (+ whatever ids your glyph(id) adds) · starts: visible, glyph drawn; draw("#id-gl", at) traces it
function laptop(id, ox, oy, glyph = mergeGlyph) {
  if (typeof glyph === "string") glyph = GLYPHS[glyph] || mergeGlyph;
  const m = make(ox, oy), W = 300, D = 200, B = 16, L = 190, t = 10;
  let g = m.box(0, 0, 0, W, D, B, { top: T.g100, left: T.g300, right: T.g500 });
  let keys = "";
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 13; c++)
      keys += `<rect x="${r1(30 + c * 18.6)}" y="${40 + r * 18}" width="14.5" height="13.5" fill="${T.hi}" stroke="${T.ink}" stroke-width="1.25" ${nsv}/>`;
  keys += `<rect x="112" y="142" width="76" height="44" fill="${T.hi}" stroke="${T.ink}" stroke-width="1.5" ${nsv}/>`;
  g += `<g transform="${m.topFace(0, 0, B, W, D)}">${keys}</g>`;
  g += m.box(0, 0, B, W, t, L, { top: T.g300, left: T.g100, right: T.g500 });
  g += `<g transform="${m.yFace(0, t, B, W, L)}">` +
    `<rect x="12" y="12" width="${W - 24}" height="${L - 24}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>` +
    glyph(id) +
    `</g>`;
  return `<g id="${id}">${g}</g>`;
}
// chip board / "engine" block; `mark` is the 2-3 letter chip text (v3: "MP")
// ids: #id (g) · starts: visible
function adapter(id, ox, oy, mark = "MP") {
  const m = make(ox, oy), W = 240, D = 160, H = 22;
  let g = m.box(0, 0, 0, W, D, H, { top: T.g100, left: T.g300, right: T.g500 });
  g += `<g transform="${m.yFace(0, D, 0, W, H)}">` +
    Array.from({ length: 15 }, (_, i) => `<rect x="${22 + i * 13.5}" y="6" width="8" height="11" fill="${T.g700}" stroke="${T.ink}" stroke-width="1" ${nsv}/>`).join("") + `</g>`;
  g += `<g transform="${m.topFace(0, 0, H, W, D)}">` +
    [[20, 30, 60, 30, 60, 60], [20, 140, 60, 140, 60, 110], [160, 80, 220, 80], [180, 30, 180, 55, 220, 55], [180, 140, 180, 110, 220, 110]]
      .map((p) => `<polyline points="${p.join(" ")}" fill="none" stroke="${T.g700}" stroke-width="1.75" ${nsv}/>`).join("") + `</g>`;
  g += m.box(195, 22, H, 26, 26, 10, { top: T.hi, left: T.g300, right: T.g500, sw: 1.75 });
  g += m.box(195, 112, H, 26, 26, 10, { top: T.hi, left: T.g300, right: T.g500, sw: 1.75 });
  g += m.box(60, 40, H, 100, 80, 14, { top: T.g900, left: T.g500, right: T.g700 });
  g += `<g transform="${m.topFace(60, 40, H + 14, 100, 80)}"><text x="50" y="50" text-anchor="middle" font-family="Inter" font-weight="600" font-size="30" fill="${T.ink}">${mark}</text></g>`;
  return `<g id="${id}">${g}</g>`;
}
// flat frontal app window (HTML)
// ids: #id (.win) · starts: visible; wipeIn("#id", at). Use appWinC when the contents must leave before a cut
const appWin = (id, x, y, w, h, title, inner) =>
  `<div id="${id}" class="win" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">` +
  `<div class="win-bar"><i></i><i></i><i></i><span>${title}</span></div>${inner}</div>`;
// check tag: lime parallelogram + ink check; "x" = dark tag + paper cross; "plus" = lime tag + ink plus
const tagInner = (kind) => {
  const pg = (fill) => `<polygon points="14,2 56,2 44,38 2,38" fill="${fill}" stroke="${T.ink}" stroke-width="2.5" stroke-linejoin="round"/>`;
  if (kind === "x") return pg(T.dark) + `<path d="M21 12 L37 28 M37 12 L21 28" fill="none" stroke="${T.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
  if (kind === "plus") return pg(T.lime) + `<path d="M29 10 V30 M19 20 H39" fill="none" stroke="${T.on}" stroke-width="3.5" stroke-linecap="round"/>`;
  return pg(T.lime) + check(17, 9, 22, 3.5);
};
// kind "none" = a name plate with no tag (e.g. an agent or service name)
// the text sits in a mask (.pt > .pw) so plateIn() can rise it in; it looks the same at rest
// ids: #id (.plate), #id-tag (svg), the name is #id .pw · starts: visible; plateIn("#id", at) and pop("#id-tag", at) keep them hidden until their times
const plate = (id, x, y, w, text, kind) =>
  `<div id="${id}" class="plate" style="left:${x}px;top:${y}px;width:${w}px"><span class="pt"><span class="pw">${text}</span></span>` +
  (kind === "none" ? "" : `<svg id="${id}-tag" class="tag" width="58" height="40" viewBox="0 0 58 40">${tagInner(kind)}</svg>`) + `</div>`;
// svg tag centred on (cx, cy)
// ids: #id (g) · starts: visible; pop("#id", at)
const stag = (id, cx, cy, kind) => `<g transform="translate(${cx - 29} ${cy - 20})"><g id="${id}">${tagInner(kind)}</g></g>`;

// ---------- more objects (v3 scenes 4-8) ----------
// ids: #id (g) · starts: visible
function ethBox(id, ox, oy, s = 1) {
  const m = make(ox, oy), w = 160 * s, d = 90 * s, h = 52 * s;
  let g = m.box(0, 0, 0, w, d, h, { top: T.g100, left: T.g300, right: T.g500 });
  const port = (x) => {
    const y = 12 * s, pw = 40 * s, ph = 26 * s;
    return `<path d="M${r1(x)} ${r1(y)} h${r1(pw)} v${r1(ph * 0.7)} h${r1(-pw * 0.2)} v${r1(ph * 0.3)} h${r1(-pw * 0.6)} v${r1(-ph * 0.3)} h${r1(-pw * 0.2)} z" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>`;
  };
  g += `<g transform="${m.yFace(0, d, 0, w, h)}">${port(22 * s)}${port(76 * s)}` +
    `<circle cx="${r1(w - 18 * s)}" cy="${r1(h / 2)}" r="${r1(5 * s)}" fill="${T.lime}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/></g>`;
  g += `<g transform="${m.xFace(w, 0, 0, d, h)}">` +
    [0, 1, 2].map((i) => `<line x1="${r1(22 * s + i * 16 * s)}" y1="${r1(14 * s)}" x2="${r1(22 * s + i * 16 * s)}" y2="${r1(h - 14 * s)}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>`).join("") + `</g>`;
  return `<g id="${id}">${g}</g>`;
}
// flat frontal stopwatch; a lime pie (thick dashed stroke) sweeps clockwise under the hand
// ids: #id, lime pie #id-pie (pathLength 1, starts full), hand #id-hand · starts: visible
function stopwatch(id, cx, cy, r) {
  const pr = r * 0.42;
  let g = `<rect x="${cx - 14}" y="${cy - r - 22}" width="28" height="16" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/>` +
    `<rect x="${cx - 5}" y="${cy - r - 8}" width="10" height="10" fill="${T.g500}" stroke="${T.ink}" stroke-width="2"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${T.hi}" stroke="${T.ink}" stroke-width="2.5"/>` +
    `<circle id="${id}-pie" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" cx="${cx}" cy="${cy}" r="${r1(pr)}" fill="none" stroke="${T.lime}" stroke-width="${r1(pr * 2)}" transform="rotate(-90 ${cx} ${cy})"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r1(pr * 2)}" fill="none" stroke="${T.ink}" stroke-width="1.75"/>`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r0 = r - (i % 3 ? 8 : 14);
    g += `<line x1="${r1(cx + Math.sin(a) * r0)}" y1="${r1(cy - Math.cos(a) * r0)}" x2="${r1(cx + Math.sin(a) * (r - 3))}" y2="${r1(cy - Math.cos(a) * (r - 3))}" stroke="${T.ink}" stroke-width="2" stroke-linecap="round"/>`;
  }
  g += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${r1(cy - pr * 2)}" stroke="${T.ink}" stroke-width="1.75"/>` +
    `<g id="${id}-hand"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${r1(cy - pr * 2)}" stroke="${T.ink}" stroke-width="3.5" stroke-linecap="round"/></g>` +
    `<circle cx="${cx}" cy="${cy}" r="7" fill="${T.ink}"/>`;
  return `<g id="${id}">${g}</g>`;
}
// spec-sheet gauge: n of 10 cells lime (spare speed), the rest light grey
// ids: #id, cells #id-c0..9 · starts: visible (n cells lime)
const gauge = (id, x, y, n) =>
  `<g id="${id}">` + Array.from({ length: 10 }, (_, i) =>
    `<rect id="${id}-c${i}" x="${x + i * 26}" y="${y}" width="22" height="30" fill="${i < n ? T.lime : T.g100}" stroke="${T.ink}" stroke-width="2"/>`).join("") + `</g>`;
// 68px flat icon tiles for the use-case checklist
const ICONS = {
  speed: `<path d="M14 46 A20 20 0 0 1 54 46" fill="none" stroke="${T.ink}" stroke-width="3.5" stroke-linecap="round"/><line x1="34" y1="46" x2="45" y2="30" stroke="${T.ink}" stroke-width="3.5" stroke-linecap="round"/><circle cx="34" cy="46" r="4.5" fill="${T.ink}"/>`,
  video: `<rect x="12" y="19" width="44" height="30" rx="7" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/><polygon points="29,26 29,42 42,34" fill="${T.ink}"/>`,
  game: `<rect x="9" y="24" width="50" height="24" rx="11" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/><path d="M22 30 V42 M16 36 H28" stroke="${T.ink}" stroke-width="3" stroke-linecap="round"/><circle cx="43" cy="33" r="3.2" fill="${T.ink}"/><circle cx="49" cy="39" r="3.2" fill="${T.ink}"/>`,
  magnet: `<path d="M20 16 V34 A14 14 0 0 0 48 34 V16" fill="none" stroke="${T.ink}" stroke-width="13"/><path d="M20 16 V34 A14 14 0 0 0 48 34 V16" fill="none" stroke="${T.g300}" stroke-width="8"/><rect x="13.5" y="12" width="13" height="10" fill="${T.hi}" stroke="${T.ink}" stroke-width="2"/><rect x="41.5" y="12" width="13" height="10" fill="${T.hi}" stroke="${T.ink}" stroke-width="2"/>`,
  download: `<polygon points="28,12 40,12 40,28 48,28 34,42 20,28 28,28" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5" stroke-linejoin="round"/><polyline points="14,42 14,54 54,54 54,42" fill="none" stroke="${T.ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  file: `<polygon points="18,10 40,10 52,22 52,58 18,58" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5" stroke-linejoin="round"/><polyline points="40,10 40,22 52,22" fill="none" stroke="${T.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="M25 34 H45 M25 43 H45 M25 52 H37" stroke="${T.ink}" stroke-width="2.5" stroke-linecap="round"/>`,
  slides: `<rect x="10" y="14" width="48" height="34" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/><path d="M18 24 H40 M18 32 H34" stroke="${T.ink}" stroke-width="3" stroke-linecap="round"/><path d="M34 48 V56 M24 56 H44" stroke="${T.ink}" stroke-width="2.5" stroke-linecap="round"/>`,
  sheet: `<rect x="11" y="13" width="46" height="42" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/><path d="M11 27 H57 M11 41 H57 M26 13 V55 M41 13 V55" stroke="${T.ink}" stroke-width="2"/>`,
  chart: `<polyline points="12,12 12,56 58,56" fill="none" stroke="${T.ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="19" y="36" width="9" height="20" fill="${T.g300}" stroke="${T.ink}" stroke-width="2"/><rect x="33" y="24" width="9" height="32" fill="${T.g300}" stroke="${T.ink}" stroke-width="2"/><rect x="47" y="30" width="9" height="26" fill="${T.g300}" stroke="${T.ink}" stroke-width="2"/>`,
  more: `<circle cx="20" cy="34" r="5" fill="${T.ink}"/><circle cx="34" cy="34" r="5" fill="${T.ink}"/><circle cx="48" cy="34" r="5" fill="${T.ink}"/>`,
};
// isolated workspace: a closed container box with a lid seam, a folder mark on top and a lime status LED
// ids: #id (g) · starts: visible
function workspace(id, ox, oy, s = 1) {
  const m = make(ox, oy), w = 150 * s, d = 150 * s, h = 90 * s;
  let g = m.box(0, 0, 0, w, d, h, { top: T.g100, left: T.g300, right: T.g500 });
  g += `<g transform="${m.yFace(0, d, 0, w, h)}">` +
    `<line x1="0" y1="${r1(h * 0.3)}" x2="${w}" y2="${r1(h * 0.3)}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>` +
    `<circle cx="${r1(w - 22 * s)}" cy="${r1(h * 0.65)}" r="${r1(6 * s)}" fill="${T.lime}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/></g>`;
  g += `<g transform="${m.xFace(w, 0, 0, d, h)}"><line x1="0" y1="${r1(h * 0.3)}" x2="${d}" y2="${r1(h * 0.3)}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/></g>`;
  g += `<g transform="${m.topFace(0, 0, h, w, d)}"><path d="M${r1(35 * s)} ${r1(45 * s)} h${r1(30 * s)} l${r1(8 * s)} ${r1(10 * s)} h${r1(42 * s)} v${r1(50 * s)} h${r1(-80 * s)} z" fill="${T.g300}" stroke="${T.ink}" stroke-width="1.75" stroke-linejoin="round" ${nsv}/></g>`;
  return `<g id="${id}">${g}</g>`;
}
// ids: none (wrap it in your own element to move it) · starts: visible
const icoTile = (k) =>
  `<svg class="ico" width="68" height="68" viewBox="0 0 68 68"><rect x="1.25" y="1.25" width="65.5" height="65.5" fill="${T.hi}" stroke="${T.ink}" stroke-width="2.5"/>${ICONS[k]}</svg>`;
const POINTER = `<path d="M3 3 L3 50 L15 39 L24 58 L33 54 L24 35 L41 35 Z" fill="${T.ink}" stroke="${T.on}" stroke-width="2.5" stroke-linejoin="round"/>`;
// ids: none (a .win-ph placeholder block; lt = the light tone) · starts: visible
const ph = (x, y, w, h, lt) => `<div class="win-ph${lt ? " lt" : ""}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`;
const js = (o) => JSON.stringify(o);

// ---------- more objects (OpenCreator reel) ----------
// more icon tiles: image (thumbnail), mic (voice), pen (scripts), figure (stick figure)
Object.assign(ICONS, {
  image: `<rect x="11" y="13" width="46" height="42" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/><polyline points="15,51 29,35 38,44 44,38 53,51" fill="none" stroke="${T.ink}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="44" cy="25" r="5" fill="${T.ink}"/>`,
  mic: `<rect x="26" y="10" width="16" height="30" rx="8" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/><path d="M18 32 A16 16 0 0 0 50 32 M34 48 V57 M25 57 H43" fill="none" stroke="${T.ink}" stroke-width="2.5" stroke-linecap="round"/>`,
  pen: `<polygon points="44,12 56,24 28,52 14,54 16,40" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="M38 18 L50 30 M16 40 L28 52" stroke="${T.ink}" stroke-width="2.5" stroke-linecap="round"/>`,
  figure: `<circle cx="34" cy="17" r="7" fill="${T.g300}" stroke="${T.ink}" stroke-width="2.5"/><path d="M34 24 V42 M20 32 L34 29 L48 34 M34 42 L24 56 M34 42 L46 55" fill="none" stroke="${T.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
});
// upright media card: a thin iso slab standing on its edge, its dark screen showing what kind of media it is.
// kind "video" (play mark + lime subtitle bar `${id}-sub`), "voice" (waveform bars `${id}-w0..14`, centre ones lime),
// "image" (mountains + lime sun `${id}-sun`). Spans x ox-14..ox+173, y oy-130..oy+108.
const WAVE = [16, 28, 20, 40, 30, 52, 38, 62, 44, 56, 34, 46, 24, 32, 18];
// ids: #id, #id-sub (video), #id-w0..14 (voice), #id-sun (image) · starts: visible
function mediaCard(id, ox, oy, kind = "video") {
  const m = make(ox, oy), w = 200, d = 16, h = 130;
  let g = m.box(0, 0, 0, w, d, h, { top: T.g300, left: T.g100, right: T.g500 });
  let s = `<rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>`;
  if (kind === "voice")
    s += WAVE.map((v, i) => `<rect id="${id}-w${i}" x="${28 + i * 10}" y="${65 - v / 2}" width="6" height="${v}" fill="${i > 4 && i < 10 ? T.lime : T.ink}" stroke="${T.ink}" stroke-width="1.25" ${nsv}/>`).join("");
  else if (kind === "image")
    s += `<polygon points="30,108 78,56 110,88 132,68 172,108" fill="${T.g300}" stroke="${T.ink}" stroke-width="1.75" stroke-linejoin="round" ${nsv}/>` +
      `<circle id="${id}-sun" cx="146" cy="40" r="13" fill="${T.lime}" stroke="${T.ink}" stroke-width="1.75" ${nsv}/>`;
  else
    s += `<polygon points="88,26 88,62 118,44" fill="${T.ink}"/>` +
      `<rect id="${id}-sub" x="46" y="78" width="108" height="11" fill="${T.lime}" stroke="${T.ink}" stroke-width="1.5" ${nsv}/>` +
      `<rect x="66" y="96" width="68" height="8" fill="${T.g100}" stroke="${T.ink}" stroke-width="1.25" ${nsv}/>`;
  g += `<g transform="${m.yFace(0, d, 0, w, h)}">${s}</g>`;
  return `<g id="${id}">${g}</g>`;
}
// version layer: a thin iso sheet at height z with its name ("V1") on the top face. Stack several at rising z
// for a version history; move whole layers (y) to explode the stack. W 300 x D 200: x ox-173..ox+260, y oy-z-16..oy+250-z.
// ids: #id (g) · starts: visible
function layer(id, ox, oy, z, text, o = {}) {
  const m = make(ox, oy), W = o.w || 300, D = o.d || 200, H = 16;
  let g = m.box(0, 0, z, W, D, H, { top: T.g100, left: T.g300, right: T.g500 });
  g += `<g transform="${m.topFace(0, 0, z + H, W, D)}">` +
    `<rect x="24" y="24" width="${W - 48}" height="${D - 48}" fill="none" stroke="${T.ink}" stroke-width="1.5" ${nsv}/>` +
    `<text x="${W / 2}" y="${D / 2 + 12}" text-anchor="middle" font-family="Inter" font-weight="600" font-size="36" fill="${T.ink}">${text}</text></g>`;
  return `<g id="${id}">${g}</g>`;
}
// settings slider (HTML, inside a window): track + lime fill + knob, resting at b (0..1) of width w.
// sliderAnim moves it from a to b: the knob glides and the fill grows with it.
// ids: fill #id-f, knob #id-k · starts: visible, resting at b; sliderAnim moves it
const slider = (id, x, y, w, b) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:14px;background:${T.g300};border:2px solid ${T.ink}">` +
  `<div id="${id}-f" style="position:absolute;left:0;top:0;bottom:0;width:${Math.round(b * w)}px;background:${T.lime};border-right:2px solid ${T.on};transform-origin:0% 50%"></div>` +
  `<div id="${id}-k" style="position:absolute;left:${Math.round(b * w) - 14}px;top:-15px;width:28px;height:40px;background:${T.hi};border:2.5px solid ${T.ink};box-sizing:border-box"></div></div>`;
const sliderAnim = (id, w, a, b, at, dur = 0.5) =>
  `tl.fromTo("#${id}-k", { x: ${Math.round((a - b) * w)} }, { x: 0, duration: ${dur}, ease: "power2.inOut" }, ${at});` +
  `tl.fromTo("#${id}-f", { scaleX: ${r1((a / b) * 100) / 100} }, { scaleX: 1, duration: ${dur}, ease: "power2.inOut" }, ${at});`;
// highlight box over a screenshot region (lime outline with dark edges on both sides); pop it on the word that names the region
// ids: #id · starts: visible; pop("#id", at)
const hlBox = (id, x, y, w, h) =>
  `<div id="${id}" data-layout-allow-overlap style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:2px solid ${T.on};box-sizing:border-box">` +
  `<div style="position:absolute;inset:0;border:4px solid ${T.lime}"><div style="position:absolute;inset:0;border:1.5px solid ${T.on}"></div></div></div>`;

// ---------- motion v4 (HarnessRouter reel): custom eases, match cuts, morphs, kinetic type, trims, pulses ----------
// Cubic-bezier solver (CSS semantics). Every ease below keeps y inside 0..1, so nothing overshoots (DESIGN.md 7).
// The same source runs in Node (to plan handoffs) and in each scene's timeline (as GSAP ease functions).
const BZ_SRC = `function bz(x1, y1, x2, y2) {
        const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
        const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
        return (u) => {
          if (u <= 0) return 0;
          if (u >= 1) return 1;
          let t = u;
          for (let i = 0; i < 8; i++) {
            const e = X(t) - u, d = dX(t);
            if (Math.abs(e) < 1e-7) return Y(t);
            if (Math.abs(d) < 1e-6) break;
            t -= e / d;
            if (t < 0 || t > 1) break;
          }
          let lo = 0, hi = 1;
          t = u;
          for (let i = 0; i < 40; i++) { const x = X(t); if (Math.abs(x - u) < 1e-7) break; if (x < u) lo = t; else hi = t; t = (lo + hi) / 2; }
          return Y(t);
        };
      }`;
// the reel's easing set (control points). out: UI entrances; outQ: softer settle; inOut: parts moving between rests;
// in: exits (accelerate away); ramp: speed-ramped handoffs (slow-fast-slow, the cut sits near peak speed);
// cam: camera drift; flow: trim paths / tubes drawing on.
const EZ = {
  out: [0.16, 1, 0.3, 1], outQ: [0.22, 1, 0.36, 1], inOut: [0.65, 0, 0.35, 1], in: [0.55, 0, 1, 0.45],
  ramp: [0.8, 0, 0.2, 1], cam: [0.45, 0, 0.55, 1], flow: [0.4, 0, 0.2, 1],
};
const bz = new Function(`return (${BZ_SRC})`)();
const E = Object.fromEntries(Object.entries(EZ).map(([k, v]) => [k, bz(...v)]));
const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;

// camera: .cam scales about (540, 864) (50% 45% of the frame) and translates by (x, y)
const CAM_O = [540, 864];
// camera and parallax moves settle within SETTLE s, then hold: a slow sub-pixel crawl across a whole scene makes
// every thin outline shimmer (its antialiasing shifts frame to frame, worst in a scaled-down player)
const SETTLE = 1.1;
const camOf = (c) => ({ s: c && c.s ? c.s : 1, x: c && c.x ? c.x : 0, y: c && c.y ? c.y : 0 });
// a rect [x, y, w, h] in a scene's .lift coords -> screen coords, under camera state c
function toScreen(c, lift, r) {
  const { s, x, y } = camOf(c);
  return [r2(CAM_O[0] + s * (r[0] - CAM_O[0]) + x), r2(CAM_O[1] + s * (r[1] + lift - CAM_O[1]) + y), r2(r[2] * s), r2(r[3] * s)];
}
// GSAP {x, y, scale} (transform-origin 0 0) that puts an element whose CSS top-left is (lx, ly) in .lift
// at screen point S with screen scale k, under camera state c
function placeAt(c, lift, lx, ly, S, k = 1) {
  const { s, x, y } = camOf(c);
  return { x: r2((S[0] - CAM_O[0] - x) / s + CAM_O[0] - lx), y: r2((S[1] - CAM_O[1] - y) / s + CAM_O[1] - lift - ly), scale: r3(k / s) };
}
const lerp = (a, b, t) => a + (b - a) * t;
const lerpR = (A, B, t) => A.map((v, i) => r2(lerp(v, B[i], t)));

// ---- handoff: an object-based match cut ----
// One object (a morph frame or a real element) travels from screen rect A (scene N) to screen rect B (scene N+1).
// The whole move is ONE eased curve over T = land - t0 (global seconds); the cut at fraction f splits it:
// scene N plays seg(ease, 0, f), scene N+1 plays seg(ease, f, 1), so position AND velocity match across the cut.
// Snap `land` to a music beat so the object settles on the beat.
function handoff({ A, B, t0, cut, land, ease = "ramp" }) {
  const T = r3(land - t0), f = r3((cut - t0) / T);
  if (!(f > 0 && f < 1)) throw new Error(`handoff: cut ${cut} must sit inside ${t0}..${land}`);
  return { A, B, M: lerpR(A, B, E[ease](f)), T, f, ease, t0, cut, land, outDur: r3(cut - t0), inDur: r3(land - cut) };
}
const segEase = (h, side) => side === "out" ? `seg(E.${h.ease}, 0, ${h.f})` : `seg(E.${h.ease}, ${h.f}, 1)`;
// a real element carried across the cut (not a morph frame). A/B/M of the handoff are its screen top-left points.
// o = { lx, ly, lift, cam } for this side: (lx, ly) = its CSS top-left in .lift; cam = the camera state while it moves
// (the end state on the out side; null on the in side, where the camera starts after the landing).
// Its screen scale follows the camera: s on the out side, 1 on the in side.
function carry(sel, h, side, o, at) {
  const s = camOf(side === "out" ? o.cam : null).s;
  const kM = lerp(s, 1, E[h.ease](h.f));
  const P = side === "out" ? [h.A, h.M] : [h.M, h.B], k = side === "out" ? [s, kM] : [kM, 1];
  const cam = side === "out" ? o.cam : null;
  const a = placeAt(cam, o.lift, o.lx, o.ly, P[0], k[0]), b = placeAt(cam, o.lift, o.lx, o.ly, P[1], k[1]);
  const dur = side === "out" ? h.outDur : h.inDur;
  return `tl.fromTo("${sel}", ${js({ ...a, transformOrigin: "0 0" })}, { x: ${b.x}, y: ${b.y}, scale: ${b.scale}, duration: ${dur}, ease: ${segEase(h, side)}, immediateRender: false }, ${at});`;
}
// morph-frame code for one side of a handoff: out = swap the source for the frame at `at`, move A -> M until the cut;
// in = frame starts at M, lands on B, then swaps for the target (`show`: selector set visible on landing)
function morphCode(id, h, side, at, show) {
  if (side === "out") return `
      mfSet("${id}", ${js(h.A)}); gsap.set("#${id}", { opacity: 0 });
      tl.set("#${id}", { opacity: 1 }, ${at});
      morph("${id}", ${js(h.A)}, ${js(h.M)}, ${at}, ${h.outDur}, ${segEase(h, "out")});`;
  return `
      mfSet("${id}", ${js(h.M)});
      morph("${id}", ${js(h.M)}, ${js(h.B)}, 0, ${h.inDur}, ${segEase(h, "in")});
      tl.set("#${id}", { opacity: 0 }, ${h.inDur});` + (show ? `
      gsap.set(q("${show}"), { opacity: 0 }); tl.set(q("${show}"), { opacity: 1 }, ${h.inDur});` : "");
}

// ---- morph frame: a window outline that changes size and place (DESIGN.md 7 "Morph": parts move, no blob tweening) ----
// Five transform-only parts (fill + four 2.5px edges), each motion-blurred on its own, so the smear follows size changes too.
// Lives in the stage's screen layer (`over`) for cross-cut handoffs, or inside .lift for a morph within one scene.
const MB = (n = 12) => `data-hf-motion-blur='{"shutterAngle":360,"shutterPhase":-180,"samplesPerFrame":${n}}'`;
// ids: #id, parts #id-f/-t/-b/-l/-r · starts: zero size (invisible); mfSet / morph / morphCode place and move it
const mframe = (id) =>
  `<div id="${id}" class="mf" data-layout-allow-overlap>` +
  [["f", "mf-f"], ["t", "mf-h"], ["b", "mf-h"], ["l", "mf-v"], ["r", "mf-v"]]
    .map(([k, c]) => `<i id="${id}-${k}" class="${c}" ${MB()} data-layout-allow-overlap></i>`).join("") + `</div>`;
// a window's outline drawn as a trim path: two halves start at the top-left corner and meet bottom-right
// ids: #id (g) with two paths · starts: hidden (dashoffset 1); draw(q("#id path"), at)
const trimRect = (id, x, y, w, h) => {
  const a = x + 1.25, b = y + 1.25, c = x + w - 1.25, d = y + h - 1.25;
  const p = (dd) => `<path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${dd}" fill="none" stroke="${T.ink}" stroke-width="2.5" stroke-linecap="square"/>`;
  return `<g id="${id}">${p(`M${a} ${b} H${c} V${d}`)}${p(`M${a} ${b} V${d} H${c}`)}</g>`;
};
// app window whose chrome + contents sit in one layer (#id-c), so the contents can wipe out and leave the bare outline
// (the outline is what a morph frame picks up at a match cut). o.attr: extra attributes on the window (e.g. MB()).
// ids: #id (.win), #id-c (chrome + contents layer) · starts: visible; wipeIn("#id-c", at) / wipeOut("#id-c", at) leaves the bare outline
const appWinC = (id, x, y, w, h, title, inner, o = {}) =>
  `<div id="${id}" class="win" ${o.attr || ""} style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div id="${id}-c" class="wc">` +
  `<div class="win-bar"><i></i><i></i><i></i><span>${title}</span></div>${inner}</div></div>`;
// highlight box drawn as a trim path (lime 4px with dark edges) around a screenshot region; HTML, place it inside the window
// ids: #id (svg), paths #id-u (dark edge) and #id-o (lime) · starts: hidden; draw(q("#id path"), at) / untrim(q("#id path"), at)
const hlTrim = (id, x, y, w, h) => {
  const P = 6, d = `M${P} ${P} H${w + P} V${h + P} H${P} Z`;
  const p = (k, c, sw) => `<path id="${id}-${k}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="miter" stroke-linecap="square"/>`;
  return `<svg id="${id}" class="hlt" data-layout-allow-overlap width="${w + 2 * P}" height="${h + 2 * P}" viewBox="0 0 ${w + 2 * P} ${h + 2 * P}" style="left:${x - P}px;top:${y - P}px">${p("u", T.on, 7.5)}${p("o", T.lime, 4)}</svg>`;
};
// data pulse: a short segment running inside a tube's core. Neutral pulses are one `dark` stroke;
// lime pulses get a dark edge (on 10 under lime 6) like every lime shape. len = fraction of the path.
// ids: #id (g, data-len) · starts: hidden; run("#id", at, dur, reps, gap)
const pulse = (id, d, o = {}) => {
  const len = o.len || 0.14, lime = !!o.lime;
  const p = (c, sw) => `<path pathLength="1" stroke-dasharray="${len} 2" stroke-dashoffset="${len}" d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="butt"/>`;
  return `<g id="${id}" data-len="${len}">${lime ? p(T.on, 10) + p(T.lime, 6) : p(T.dark, o.w || 6)}</g>`;
};
// one masked word (the unit kin / kout move); the mask is meant to clip, so the layout audit is told so
// ids: none (.km mask > .kw word) · starts: visible
const kword = (w) => `<span class="km" data-layout-allow-overflow><span class="kw">${w}</span></span>`;
// kinetic label: same type as label() (Inter 400 30px caps, 0.04em, 36px leading), each word in a mask so kin() can rise it.
// (x, y) is the first baseline, like txt(). a: "start" | "middle" | "end".
// ids: #id, words .kw inside · starts: visible; kin("#id", at) keeps the words hidden until they rise, kout / L.kspan take them off
const klabel = (id, x, y, lines, o = {}) => {
  const a = o.a || "start";
  const pos = a === "end" ? `right:${1080 - x}px;text-align:right` : a === "middle" ? `left:${x - 300}px;width:600px;text-align:center` : `left:${x}px`;
  return `<div id="${id}" class="klab" style="top:${y - 29}px;${pos}">` +
    lines.map((l) => `<div>${l.split(" ").map(kword).join(" ")}</div>`).join("") + `</div>`;
};
// typed value: characters rise in one by one inside a mask (no caret needed); type() / untype() drive it.
// "--" stays one unit: split apart, the two inline-block hyphens lose their kerning and read as "- -"
// ids: #id, characters .kw inside · starts: visible; type("#id", at, cps) keeps them hidden until they type in
const typed = (id, text) =>
  `<span id="${id}" class="km" data-layout-allow-overflow>${(text.match(/--|[\s\S]/g) || []).map((c) => `<span class="kw">${c}</span>`).join("")}</span>`;
// music beat grid: beats(bpm, phase) -> snap(t) = the nearest beat to t (global seconds); pass several grids
// as [[from, bpm, phase], ...] when the bed restarts mid-reel
const beatGrid = (grids) => (t) => {
  const g = grids.filter((x) => t >= x[0] - 0.3).pop() || grids[0];
  const P = 60 / g[1], k = Math.round((t - g[2]) / P);
  return r3(g[2] + k * P);
};

// ---------- crafted objects (Anatomy kit via anat.cjs; DESIGN.md 5.8) ----------
// Built from real parts (base, bevel, seam, screws, glands, lamps), drawn in the 3 flat tones with ink outlines.
// Each returns { svg, ...ids and screen points } so a scene can wire tubes to its ports and animate its parts.
const anat = (ox, oy, u) => require("./anat.cjs")(T, ox, oy, u);
// lamp on a vertical face: dark well, plus a lime cap (opacity 0) the scene fades on for the active route
const lampOf = (A, id, c, r, axis) => `<path d="${A.circ(c, r, axis)}" fill="${T.g900}" stroke="${T.ink}" stroke-width="${r > 5 ? 1.5 : 1.25}"/>` +
  `<path id="${id}" d="${A.circ(c, r, axis)}" fill="${T.lime}" stroke="${T.ink}" stroke-width="${r > 5 ? 1.5 : 1.25}" opacity="0"/>`;
// rotary selector: base on feet, housing with two output glands (+y = port 0, lower-left; +x = port 1, lower-right)
// and a lamp each, detent scale, collar, knob with grip ring + pointer, input coupling on the axis. (ox, oy) = axis on
// the ground; u = size. ids: parts `${id}-p0..p4` (bottom-up), pointer `${id}-ptr` (gsap.set svgOrigin "0 0"; rotation
// 0 = port 0, -90 = port 1), lamps `${id}-lp0/1`. Points: top (input enters here, from above), ports [tip0, tip1].
function selector(id, ox, oy, u = 1.3) {
  const A = anat(ox, oy, u), K = A.K;
  const basePl = { x: -122, y: -122, w: 244, d: 244, r: 16 }, housePl = { x: -84, y: -84, w: 168, d: 168, r: 12 };
  const ZB = 14, ZH = 74, ZC = 82, ZK = 124, ZT = 132;
  const pA =
    [[-98, -98], [98, -98], [-98, 98], [98, 98]].map(([x, y]) => A.cyl(x, y, 10, -9, 9, { steps: 24, top: T.g500 })).join("") +
    A.slab(basePl, 0, ZB, { top: T.g500, bevel: 3 }) +
    A.ink(K.planOutline(K.insetPlan(basePl, 9), ZB, A.PR), 1.25) +
    K.corners(basePl, 18).map(([x, y]) => A.screw(x, y, ZB)).join("");
  const det = [-22.5, 0, 22.5, 45, 67.5, 90, 112.5].map((d) => (d === 0 || d === 90 ? A.tick(0, 0, ZH, d, 63, 77, 2.5) : A.tick(0, 0, ZH, d, 66, 74, 1.5))).join("");
  const pB =
    A.slab(housePl, ZB, ZH - ZB, { top: T.g100, bevel: 3 }) +
    A.ink(K.sideSeam(housePl, 28, A.PR), 1.25) +
    A.gland("y", [0, 0, 46], 84, 106, 13) + A.gland("x", [0, 0, 46], 84, 106, 13) +
    lampOf(A, `${id}-lp0`, [-54, 84, 56], 6.5, "y") + lampOf(A, `${id}-lp1`, [84, -54, 56], 6.5, "x") + det;
  const pC = A.cyl(0, 0, 56, ZH, ZC - ZH, { top: T.g500 });
  const grip = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return `<line x1="${A.f(Math.cos(a) * 37)}" y1="${A.f(Math.sin(a) * 37)}" x2="${A.f(Math.cos(a) * 42)}" y2="${A.f(Math.sin(a) * 42)}" stroke="${T.ink}" stroke-width="1.25" stroke-linecap="round" ${nsv}/>`;
  }).join("");
  const ptr = `<line x1="0" y1="15" x2="0" y2="38" stroke="${T.ink}" stroke-width="7" stroke-linecap="round" ${nsv}/>`;
  const pD = A.cyl(0, 0, 46, ZC, ZK - ZC, { top: T.g100, bevel: 3 }) + `<g transform="${A.topM(0, 0, ZK)}"><g id="${id}-ptr">${grip}${ptr}</g></g>`;
  const pE = A.cyl(0, 0, 13, ZK, ZT - ZK, { steps: 32, top: T.g300 });
  const svg = `<g id="${id}">` + [pA, pB, pC, pD, pE].map((g, i) => `<g id="${id}-p${i}">${g}</g>`).join("") + `</g>`;
  return { svg, parts: [0, 1, 2, 3, 4].map((i) => `#${id}-p${i}`), top: A.at([0, 0, ZT]), ports: [A.at([0, 106, 46]), A.at([106, 0, 46])] };
}
// router board: standoffs, bevelled board with seam, vent slots, screws and traces; a chip (mark) with pins; two
// capacitors and an input socket. Three output glands, each with a lamp: port 0 and 1 on the +y face (lower-left),
// port 2 on the +x face (lower-right). (ox, oy) = the board's back corner on the ground (same footprint as adapter()).
// ids: parts `${id}-hp0..hp2` (board, chip, small parts), lamps `${id}-lmp0..2`. Points: sock (input, from above), ports.
function board(id, ox, oy, mark = "HR", u = 1) {
  const A = anat(ox, oy, u), K = A.K;
  const bd = { x: 0, y: 0, w: 240, d: 160, r: 12 }, H = 28, sock = [58, 18];
  const part0 =
    [[22, 22], [218, 22], [22, 138], [218, 138]].map(([x, y]) => A.cyl(x, y, 8, -8, 8, { steps: 24, top: T.g500 })).join("") +
    A.slab(bd, 0, H, { top: T.g100, bevel: 3 }) +
    A.ink(K.sideSeam(bd, 9, A.PR), 1.25) +
    Array.from({ length: 6 }, (_, i) => A.ink(K.segment([118 + i * 9, 160, 8], [118 + i * 9, 160, 20], A.PR), 1.5)).join("") +
    A.gland("y", [70, 0, 14], 160, 177, 9) + A.gland("y", [216, 0, 14], 160, 177, 9) + A.gland("x", [0, 70, 14], 240, 257, 9) +
    lampOf(A, `${id}-lmp0`, [94, 160, 14], 4.5, "y") + lampOf(A, `${id}-lmp1`, [192, 160, 14], 4.5, "y") + lampOf(A, `${id}-lmp2`, [240, 46, 14], 4.5, "x") +
    K.corners(bd, 12).map(([x, y]) => A.screw(x, y, H, 4.5)).join("") +
    `<g transform="${A.topM(0, 0, H)}">` +
    [[20, 60, 60, 60, 60, 80], [20, 140, 60, 140, 60, 110], [160, 80, 222, 80], [180, 40, 180, 55, 222, 55], [180, 140, 180, 110, 222, 110], [58, 30, 80, 30, 80, 40]]
      .map((q) => `<polyline points="${q.join(" ")}" fill="none" stroke="${T.g700}" stroke-width="1.75" ${nsv}/>`).join("") + `</g>`;
  const pins = Array.from({ length: 7 }, (_, i) => A.ink(K.lineOnTop([68 + i * 14, 120], [68 + i * 14, 127], H, A.PR), 1.5) +
    A.ink(K.lineOnTop([160, 46 + i * 11], [167, 46 + i * 11], H, A.PR), 1.5)).join("");
  const part1 = pins + A.slab({ x: 60, y: 40, w: 100, d: 80, r: 5 }, H, 14, { top: T.g900, lit: T.g500, dark: T.g700, bevel: 2 }) +
    `<g transform="${A.topM(60, 40, H + 14)}"><text x="50" y="50" text-anchor="middle" font-family="Inter" font-weight="600" font-size="30" fill="${T.ink}">${mark}</text></g>`;
  const part2 = [[208, 35], [208, 125]].map(([x, y]) => A.cyl(x, y, 10, H, 13, { steps: 32, top: T.g300 }) + A.ink(K.ring(x, y, 5, H + 13, A.PR, 20), 1.25)).join("") +
    A.cyl(sock[0], sock[1], 10, H, 9, { steps: 32, top: T.g300 }) +
    `<path d="${K.ring(sock[0], sock[1], 5.5, H + 9, A.PR, 20)}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.25"/>`;
  const svg = `<g id="${id}">` + [part0, part1, part2].map((g, i) => `<g id="${id}-hp${i}">${g}</g>`).join("") + `</g>`;
  return { svg, parts: [0, 1, 2].map((i) => `#${id}-hp${i}`), sock: A.at([sock[0], sock[1], H + 9]), ports: [A.at([70, 177, 14]), A.at([216, 177, 14]), A.at([257, 70, 14])] };
}
// storage cabinet (server rack; OpenAI Habitat reel): a plinth on four levelling feet, a bevelled body with a side
// seam, a vent grille, a lower side panel and four screws on its +x side; on its front (+y) a door frame holding a
// status panel (lime bar + lamp) and two columns of six drive sleds, each with a recess, a handle and an LED (one lit);
// a separate top cover with a cable-entry gland (lanes enter here) and four screws. (ox, oy) = the back corner on the
// ground; u = size (240 x 170 x 340 at u = 1; the plinth adds 6 round and 22 below). Place it with rackAt.
// ids: #id (g), parts #id-p0 (feet, plinth, body, side) #id-p1 (front: frame, panel, sleds) #id-p2 (top cover), lamp #id-lmp · starts: visible; assemble(q(parts), at), or move #id-p1 out along +y / #id-p2 up for an exploded view
function rack(id, ox, oy, u = 1) {
  const A = anat(ox, oy, u), W = 240, D = 170, H = 340, CAP = 10;
  const P = (x, y, z) => A.at([x, y, z]), pt = (q) => q.map(r1).join(" ");
  const poly = (pts, fill, sw = 1.5, stroke = T.ink) =>
    `<path d="M${pts.map((q) => pt(P(...q))).join(" L")} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const fy = (x0, x1, z0, z1) => [[x0, D, z0], [x1, D, z0], [x1, D, z1], [x0, D, z1]];      // a rect on the front
  const fx = (y0, y1, z0, z1) => [[W, y0, z0], [W, y1, z0], [W, y1, z1], [W, y0, z1]];      // a rect on the +x side
  const line = (a, b, sw = 1.5, c = T.ink) => `<path d="M${pt(P(...a))} L${pt(P(...b))}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`;
  // p0: feet, plinth, body, the +x side's seam, grille, screws and lower panel
  let p0 = [[16, 16], [W - 16, 16], [16, D - 16], [W - 16, D - 16]]
    .map(([x, y]) => A.cyl(x, y, 9, -22, 8, { lit: T.g500, dark: T.g700, top: T.g300, sw: 1.5 })).join("");
  p0 += A.slab({ x: -6, y: -6, w: W + 12, d: D + 12, r: 6 }, -14, 14, { lit: T.g500, dark: T.g700, top: T.g300, bevel: 2 });
  p0 += A.slab({ x: 0, y: 0, w: W, d: D, r: 3 }, 0, H - CAP, { bevel: 3 });
  p0 += line([W, 0, 150], [W, D, 150], 1.25);
  p0 += poly(fx(22, D - 22, 190, 300), T.g700, 1.5);
  p0 += Array.from({ length: 9 }, (_, i) => line([W, 34 + i * 12.8, 202], [W, 34 + i * 12.8, 288], 2)).join("");
  p0 += [[14, 14], [D - 14, 14], [14, 136], [D - 14, 136]].map(([y, z]) => `<path d="${A.circ([W, y, z], 4.5, "x")}" fill="${T.g300}" stroke="${T.ink}" stroke-width="1.25"/>`).join("");
  p0 += poly(fx(30, D - 30, 40, 120), T.g500, 1.25);
  // p1: the front: door frame, status panel, two columns of six drive sleds
  let p1 = poly(fy(10, W - 10, 10, H - CAP - 8), "none", 1.5);
  p1 += poly(fy(24, W - 24, 274, 312), T.g900, 1.5) + poly(fy(34, 104, 288, 298), T.lime, 1.25, T.on);
  p1 += `<path id="${id}-lmp" d="${A.circ([W - 42, D, 293], 6, "y")}" fill="${T.lime}" stroke="${T.on}" stroke-width="1.5"/>`;
  for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) {
    const x0 = 24 + i * 100, x1 = x0 + 92, z0 = 24 + j * 41, z1 = z0 + 34, zm = (z0 + z1) / 2, lit = i === 0 && j === 4;
    p1 += poly(fy(x0, x1, z0, z1), T.g700, 1.5) + poly(fy(x0 + 4, x1 - 4, z0 + 4, z1 - 4), T.g300, 1.25) +
      line([x0 + 12, D, zm], [x0 + 52, D, zm], 2.5, T.g100) + line([x0 + 12, D, zm], [x0 + 52, D, zm], 1, T.ink) +
      `<path d="${A.circ([x1 - 14, D, zm], 4, "y")}" fill="${lit ? T.lime : T.g900}" stroke="${lit ? T.on : T.ink}" stroke-width="1.25"/>`;
  }
  // p2: the top cover with its cable-entry gland and screws
  let p2 = A.slab({ x: 2, y: 2, w: W - 4, d: D - 4, r: 3 }, H - CAP, CAP, { bevel: 2 });
  p2 += A.cyl(W / 2, D / 2, 26, H, 6, { lit: T.g300, dark: T.g500, top: T.g100, sw: 2 }) +
    `<path d="${A.K.ring(W / 2, D / 2, 14, H + 6, A.PR, 32)}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.5"/>`;
  p2 += [[16, 16], [W - 16, 16], [16, D - 16], [W - 16, D - 16]].map(([x, y]) => A.screw(x, y, H, 5)).join("");
  const svg = `<g id="${id}"><g id="${id}-p0">${p0}</g><g id="${id}-p1">${p1}</g><g id="${id}-p2">${p2}</g></g>`;
  const c = [[-6, -6, -22], [W + 6, -6, -22], [W + 6, D + 6, -22], [-6, D + 6, -22], [0, 0, H + 6], [W, 0, H + 6], [W, D, H + 6], [0, D, H + 6]];
  return { svg, parts: [`#${id}-p0`, `#${id}-p1`, `#${id}-p2`], hull: hullOf(c.map((q) => P(...q).map(r1))) };
}
// a storage cabinet placed by its screen footprint: cx = the screen x of its centre, base = the screen y of its body's
// front-bottom corner. Returns rack()'s { svg, parts, hull } plus top (the lid centre, where lanes enter), front (the
// front-bottom corner: an implode seed or silhouette start), box = its [x, y, w, h] for a scene's boxes, ox, oy, W, D, H
// (px) and m = make(ox, oy) for points on it (m.P(x, y, z) in px).
// ids: as rack() · starts: visible
function rackAt(id, cx, base, u = 1) {
  const W = 240 * u, D = 170 * u, H = 340 * u;
  const ox = r1(cx - ((W - D) * C) / 2), oy = r1(base - (W + D) / 2);
  const m = make(ox, oy), r = rack(id, ox, oy, u);
  return { ...r, top: m.P(W / 2, D / 2, H).map(r1), front: m.P(W, D, 0).map(r1), box: boundsOf(r.hull), ox, oy, W, D, H, m };
}

// ---------- shell ----------
const CSS = `
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter-var.woff2") format("woff2"); font-weight: 100 900; }
    #root { position: absolute; inset: 0; overflow: hidden; color: ${T.ink}; font-family: "Inter", sans-serif; }
    .stage, .cam { position: absolute; inset: 0; }
    .cam { transform-origin: 50% 45%; }
    .lift { position: absolute; left: 0; width: 1080px; height: 1920px; } /* the scene's art layer; its top = the scene's lift */
    .art { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; } /* the full-frame svg inside .lift (the scene's svg string) */
    .win { position: absolute; background: ${T.hi}; border: 2.5px solid ${T.ink}; overflow: hidden; } /* window or screenshot frame: hi fill, 2.5px ink edge; border-box, so it holds (w - 5) x (h - 5) */
    .win-bar { position: relative; height: 46px; background: ${T.hi}; border-bottom: 2.5px solid ${T.ink}; display: flex; align-items: center; padding-left: 14px; gap: 8px; } /* a drawn window's 46px title bar (drawn windows only, never over a screenshot) */
    .win-bar i { width: 12px; height: 12px; border-radius: 50%; border: 1.75px solid ${T.ink}; background: ${T.hi}; }
    .win-bar span { position: absolute; left: 0; right: 0; text-align: center; font-size: 26px; font-weight: 500; }
    .win-ph { position: absolute; background: ${T.g300}; border: 1.75px solid ${T.ink}; } /* placeholder block in a drawn window (g300) */
    .win-ph.lt { background: ${T.g100}; } /* the light placeholder tone (g100) */
    .plate { position: absolute; height: 68px; background: ${T.hi}; border: 2.5px solid ${T.ink}; display: flex; align-items: center; justify-content: space-between; padding: 0 12px 0 22px; font-size: 30px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; } /* label plate, 68px tall; plate() builds it */
    .tag { display: block; }
    .row { position: absolute; width: 700px; height: 68px; } /* a 700 x 68 checklist row (icon tile + plate) */
    .ico { position: absolute; left: 0; top: 0; width: 68px; height: 68px; } /* 68px icon tile slot */
    .pbar { position: absolute; background: ${T.hi}; border: 2.5px solid ${T.ink}; overflow: hidden; } /* progress bar track */
    .pfill { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; background: ${T.lime}; border-right: 2.5px solid ${T.on}; transform-origin: 0% 50%; } /* lime progress fill (tween scaleX) */
    .code { position: absolute; font-size: 24px; font-weight: 500; white-space: pre; font-variant-numeric: tabular-nums; } /* code / terminal / field text: Inter 500 24px, pre, tabular (set font-size inline to change) */
    .rate { position: absolute; font-size: 30px; font-weight: 600; font-variant-numeric: tabular-nums; } /* data readout: Inter 600 30px, tabular */
    .tagbox { position: relative; width: 58px; height: 40px; }
    .tagbox svg { position: absolute; left: 0; top: 0; }
    .cursor { position: absolute; left: 0; top: 0; } /* the pointer svg (POINTER) */
    .ctr { position: absolute; left: 0; width: 1080px; display: flex; justify-content: center; } /* full-width row that centres its child (CTA url, follow line) */
    .url { background: ${T.hi}; border: 2.5px solid ${T.ink}; padding: 12px 26px 14px; font-size: 34px; font-weight: 500; letter-spacing: 0.01em; } /* the CTA url plate */
    .ftxt { font-size: 56px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.15; } /* the CTA follow line, Inter 600 56px */
    .hl { position: relative; white-space: nowrap; }
    .hl i { position: absolute; left: -6px; right: -6px; bottom: 2px; height: 20px; background: ${T.lime}; border: 2.5px solid ${T.on}; transform-origin: 0% 50%; }
    .hl b { position: relative; font-weight: inherit; }
    .btn { position: absolute; width: 420px; height: 92px; }
    .bst { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 18px; border: 2.5px solid ${T.ink}; font-size: 36px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; }
    .bst.on { background: ${T.ink}; color: ${T.hi}; }
    .bst.off { background: ${T.hi}; color: ${T.ink}; opacity: 0; }
    .over { position: absolute; inset: 0; } /* the stage's screen layer above the camera (a scene's over html) */
    .mf { position: absolute; left: 0; top: 0; width: 0; height: 0; }
    .mf i { position: absolute; left: 0; top: 0; display: block; transform-origin: 0 0; }
    .mf .mf-f { width: 100px; height: 100px; background: ${T.hi}; }
    .mf .mf-h { width: 100px; height: 2.5px; background: ${T.ink}; }
    .mf .mf-v { width: 2.5px; height: 100px; background: ${T.ink}; }
    .pt { display: block; overflow: hidden; line-height: 1.25; } /* a plate's name mask */
    .pw { display: block; }
    .klab { position: absolute; font-size: 30px; font-weight: 400; letter-spacing: 0.04em; line-height: 36px; white-space: nowrap; } /* kinetic label text (klabel builds it) */
    .km { display: inline-block; overflow: hidden; vertical-align: top; } /* a word or character mask (kword, typed, odo) */
    .kw { display: inline-block; } /* the masked unit kin / kout / type move */
    .hlt { position: absolute; overflow: visible; } /* trim highlight box svg (hlTrim) */
    .wc { position: absolute; inset: 0; } /* a window's contents layer (#id-c), the thing wipeIn / wipeOut clip */
    .plane { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; } /* full-frame group that drifts as one parallax plane (drift) */
`;
// shared timeline helpers (seek-safe: only fromTo/to tweens on a paused timeline)
const HELPERS = `
      const q = (s) => document.querySelectorAll(s);
      const bz = ${BZ_SRC};
      const E = {${Object.entries(EZ).map(([k, v]) => ` ${k}: bz(${v.join(", ")})`).join(",")} };
      // a slice [a, b] of an ease, renormalised: the two sides of a cut play seg(e, 0, f) and seg(e, f, 1)
      const seg = (e, a, b) => { const ea = e(a), eb = e(b); return (u) => (e(a + u * (b - a)) - ea) / (eb - ea); };
      const slide = (s, at, dx = 40, dy = -23, dur = 0.3) => tl.fromTo(s, { x: dx, y: dy, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: dur, ease: E.out }, at);
      const fadeUp = (s, at, d = 10, dur = 0.25) => tl.fromTo(s, { y: d, opacity: 0 }, { y: 0, opacity: 1, duration: dur, ease: E.out }, at);
      const draw = (s, at, dur = 0.5) => {
        tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.01 }, at);
        tl.fromTo(s, { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 }, duration: dur, ease: E.flow }, at);
      };
      // trims tween the stroke-dashoffset ATTRIBUTE: the CSS property snaps to whole numbers under pathLength="1"
      // trim off: the stroke retracts from its start toward its end
      // (hidden once retracted: a round cap still paints a dot at a zero-length dash)
      const untrim = (s, at, dur = 0.35, st = 0) => {
        tl.fromTo(s, { attr: { "stroke-dashoffset": 0 } }, { attr: { "stroke-dashoffset": -1 }, duration: dur, ease: E.in, stagger: st, immediateRender: false }, at);
        const n = typeof s === "string" ? q(s).length : s.length || 1;
        tl.set(s, { opacity: 0 }, at + dur + st * (n - 1));
      };
      const wipe = (s, at, dur = 0.38) => tl.fromTo(s, { scaleX: 0 }, { scaleX: 1, duration: dur, ease: E.out, transformOrigin: "0% 50%" }, at);
      const unwipe = (s, at, dur = 0.3) => tl.fromTo(s, { scaleX: 1 }, { scaleX: 0, duration: dur, ease: E.in, transformOrigin: "100% 50%", immediateRender: false }, at);
      const pop = (s, at) => tl.fromTo(s, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.2, ease: E.out, transformOrigin: "50% 50%" }, at);
      const unpop = (s, at) => tl.fromTo(s, { scale: 1, opacity: 1 }, { scale: 0.6, opacity: 0, duration: 0.14, ease: E.in, transformOrigin: "50% 50%", immediateRender: false }, at);
      const lead = (id, at) => { draw("#" + id + "-l", at, 0.32); pop("#" + id + "-h", at + 0.28); };
      const unlead = (id, at) => { untrim("#" + id + "-l", at, 0.25); unpop("#" + id + "-h", at); };
      // clip reveals: left -> right in, and out toward the right
      const wipeIn = (s, at, dur = 0.3, st = 0) => tl.fromTo(s, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: dur, ease: E.out, stagger: st }, at);
      const wipeOut = (s, at, dur = 0.18, st = 0) => tl.fromTo(s, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 100%)", duration: dur, ease: E.in, stagger: st, immediateRender: false }, at);
      // kinetic type: masked words rise in (and leave upward)
      const kin = (s, at, st = 0.05, dur = 0.3) => tl.fromTo(q(s + " .kw"), { yPercent: 110 }, { yPercent: 0, duration: dur, ease: E.out, stagger: st }, at);
      const kout = (s, at, st = 0.03, dur = 0.18) => tl.fromTo(q(s + " .kw"), { yPercent: 0 }, { yPercent: -110, duration: dur, ease: E.in, stagger: st, immediateRender: false }, at);
      // typed value: one character every cps seconds; untype removes them last-first
      const type = (s, at, cps = 0.04) => tl.fromTo(q(s + " .kw"), { yPercent: 105 }, { yPercent: 0, duration: 0.16, ease: E.out, stagger: cps }, at);
      const untype = (s, at, cps = 0.03) => tl.fromTo(q(s + " .kw"), { yPercent: 0 }, { yPercent: 105, duration: 0.12, ease: E.in, stagger: { each: cps, from: "end" }, immediateRender: false }, at);
      // label plate: the frame wipes in, the name rises in its mask (a swapPlate's second name stays below until swapName)
      const plateIn = (s, at, dur = 0.3) => { wipeIn(s, at, dur); tl.fromTo(s + " .pw:not([data-swap-b])", { yPercent: 110 }, { yPercent: 0, duration: dur, ease: E.out }, at + 0.1); };
      const away = (s, at, dy = -24, dur = 0.18, st = 0) => tl.fromTo(s, { y: 0, opacity: 1 }, { y: dy, opacity: 0, duration: dur, ease: E.in, stagger: st, immediateRender: false }, at);
      // parallax plane: a group drifts against the camera, a few px, settling with it (never longer than SETTLE)
      const drift = (s, at, dur, dy, dx = 0) => tl.fromTo(s, { x: 0, y: 0 }, { x: dx, y: dy, duration: Math.min(dur, ${SETTLE}), ease: E.cam }, at);
      // data pulse (pulse() in the lib): the segment runs the tube start -> end at an even pace
      const run = (s, at, dur = 0.7, reps = 0, gap = 0) => {
        const g = document.querySelector(s), len = +g.getAttribute("data-len");
        tl.fromTo(q(s + " path"), { attr: { "stroke-dashoffset": len } }, { attr: { "stroke-dashoffset": -1 }, duration: dur, ease: "none", repeat: reps, repeatDelay: gap, immediateRender: false }, at);
      };
      // morph frame (mframe() in the lib): rect r = [x, y, w, h]
      const mfV = (r) => ({
        f: { x: r[0], y: r[1], scaleX: r[2] / 100, scaleY: r[3] / 100 }, t: { x: r[0], y: r[1], scaleX: r[2] / 100 },
        b: { x: r[0], y: r[1] + r[3] - 2.5, scaleX: r[2] / 100 }, l: { x: r[0], y: r[1], scaleY: r[3] / 100 },
        r: { x: r[0] + r[2] - 2.5, y: r[1], scaleY: r[3] / 100 },
      });
      const mfSet = (id, r) => { const v = mfV(r); for (const k in v) gsap.set("#" + id + "-" + k, v[k]); };
      const morph = (id, A, B, at, dur, ease) => {
        const a = mfV(A), b = mfV(B);
        for (const k in a) tl.fromTo("#" + id + "-" + k, a[k], { ...b[k], duration: dur, ease, immediateRender: false }, at);
      };
      // drop-in (DESIGN.md 5.8 "assemble bottom-up"): an element or a list falls dy px into place with a short fade.
      // The from-state is set once at build and both moves are .to tweens, so the pair never trips
      // gsap_repeated_fromto_without_baseline. o = { dy (-40), dur (0.5), fade (0.1), stagger (0), ease (E.out) }
      const dropIn = (s, at, o = {}) => {
        const dy = o.dy == null ? -40 : o.dy, dur = o.dur || 0.5, fade = o.fade || 0.1, st = o.stagger || 0;
        gsap.set(s, { y: dy, opacity: 0 });
        tl.to(s, { y: 0, duration: dur, ease: o.ease || E.out, stagger: st }, at);
        tl.to(s, { opacity: 1, duration: fade, ease: "none", stagger: st }, at);
      };
      // a crafted object's parts, bottom-up (pass its parts list: assemble(q("#a-p0, #a-p1"), at))
      const assemble = (s, at, o = {}) => dropIn(s, at, { stagger: 0.07, ...o });
      // a MASS object lands under the reel's gravity (DESIGN.md 7 "Mass objects"; reel-direction physics.md): it falls
      // dy px on power1.in (time from G = 6000 px/s2), stretches into the fall, squashes by its class on contact,
      // rebounds height x e (light 2 hops, medium and heavy 1, none under 3 px) and settles. Never for interface or type
      // (they don't overshoot). Returns the contact time: put dust, glints and kick() on it. Starts hidden at its drop
      // position (set at build). Don't also pop() / bpop() the same element (their scale origin is 50% 50%).
      // o = { mass: "light" | "medium" | "heavy" (medium), dy (120), dx (0; a throw from dx px aside: constant x speed,
      // so the path is a parabola), e, sq (squash), rigid (caps squash at 2%: metal, glass), fade (0.05), origin ("50% 100%") }
      const land = (s, at, o = {}) => {
        const M = { light: [0.28, 0.07, 0.33, 2], medium: [0.15, 0.04, 0.45, 1], heavy: [0.06, 0.025, 0.6, 1] }[o.mass || "medium"];
        const G = 6000, fr = 1 / 30, dy = o.dy == null ? 120 : o.dy, dx = o.dx || 0, e = o.e == null ? M[0] : o.e;
        const sq = Math.min(o.sq == null ? M[1] : o.sq, o.rigid ? 0.02 : 1), tf = Math.sqrt(2 * dy / G);
        gsap.set(s, { y: -dy, x: -dx, opacity: 0, scaleX: 1, scaleY: 1, transformOrigin: o.origin || "50% 100%" });
        tl.to(s, { opacity: 1, duration: o.fade == null ? 0.05 : o.fade, ease: "none" }, at);
        tl.to(s, { y: 0, duration: tf, ease: "power1.in" }, at);
        if (dx) tl.to(s, { x: 0, duration: tf, ease: "none" }, at);
        tl.to(s, { scaleY: 1 + sq * 0.5, scaleX: 1 - sq * 0.25, duration: tf, ease: "power2.in" }, at);
        const hit = at + tf;
        let t = hit, h = dy * e, k = sq, n = 0;
        tl.to(s, { scaleY: 1 - k, scaleX: 1 + k, duration: fr, ease: "power1.out" }, t);
        while (h >= 3 && n < M[3]) {
          const tu = Math.sqrt(2 * h / G);
          tl.to(s, { scaleY: 1 + k * 0.3, scaleX: 1 - k * 0.15, duration: tu, ease: E.out }, t + fr);
          tl.to(s, { y: -h, duration: tu, ease: "power1.out" }, t + fr);
          tl.to(s, { y: 0, duration: tu, ease: "power1.in" }, t + fr + tu);
          t += fr + 2 * tu; k *= 0.5; h *= e; n++;
          tl.to(s, { scaleY: 1 - k, scaleX: 1 + k, duration: fr, ease: "power1.out" }, t);
        }
        tl.to(s, { scaleY: 1 + k * 0.3, scaleX: 1 - k * 0.15, duration: M[2] * 0.35, ease: E.out }, t + fr);
        tl.to(s, { scaleY: 1, scaleX: 1, duration: M[2] * 0.65, ease: E.outQ }, t + fr + M[2] * 0.35);
        return hit;
      };
      // camera kick on a medium / heavy impact (DESIGN.md 7 "Mass objects"): the scene's camera dips px down over 2 f,
      // comes back past rest by a third over 4 f and rests over 6 f. One per impact, never a shake, never for interface.
      // Call it at land()'s contact time; px: medium 2, heavy 4-6. Uses yPercent, so it never fights the camera's own move.
      const kick = (p, at, px = 4) => {
        const c = "#" + p + "-cam", fr = 1 / 30, u = (v) => v / 19.2;
        tl.to(c, { yPercent: u(px), duration: 2 * fr, ease: "power1.out" }, at);
        tl.to(c, { yPercent: u(-px / 3), duration: 4 * fr, ease: E.inOut }, at + 2 * fr);
        tl.to(c, { yPercent: 0, duration: 6 * fr, ease: E.outQ }, at + 6 * fr);
      };
      // swapPlate()'s roll: the old name rises out of the mask as the new one rises in; the old tag (if any) pops out
      // and the new value's tag (swapPlate's kindTo, if any) pops in as the roll lands
      const swapName = (id, at, dur = 0.36) => {
        tl.fromTo("#" + id + "-a", { yPercent: 0 }, { yPercent: -110, duration: dur, ease: E.inOut }, at);
        tl.fromTo("#" + id + "-b", { yPercent: 110 }, { yPercent: 0, duration: dur, ease: E.inOut }, at);
        if (document.querySelector("#" + id + "-tag")) unpop("#" + id + "-tag", at);
        if (document.querySelector("#" + id + "-tag2")) pop("#" + id + "-tag2", at + dur * 0.6);
      };
      // packet cube travels a sampled path, looping with an even pace
      const flow = (s, pts, at, dur, reps) => {
        const kf = { easeEach: "none" };
        pts.forEach((p, i) => { kf[(i / (pts.length - 1)) * 100 + "%"] = { x: p[0], y: p[1] }; });
        tl.set(s, { x: pts[0][0], y: pts[0][1] }, 0);
        tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.01 }, at);
        tl.to(s, { keyframes: kf, ease: "none", duration: dur, repeat: Math.max(0, reps) }, at);
      };
      // ---- explainer transitions (from /explainer-reel's XR, Prism reel; DESIGN.md 7 "Explainer transitions") ----
      // a CSS blur filter value of n px (the explainer transitions blur as they move; motion only, never a resting look)
      const BL = (n) => "blur(" + n + "px)";
      // component entrance (XR.enter): fade + scale 0.95 + rise + blur 12 -> sharp, E.out. For drawn windows, cards,
      // tag rows and readouts that arrive on their word. o = { y (60), s (0.95), d (0.3), blur (12), stagger }
      const enter = (s, at, o = {}) => tl.fromTo(s, { opacity: 0, y: o.y == null ? 60 : o.y, scale: o.s || 0.95, filter: BL(o.blur == null ? 12 : o.blur) },
        { opacity: 1, y: 0, scale: 1, filter: BL(0), duration: o.d || 0.3, ease: E.out, stagger: o.stagger || 0, transformOrigin: "50% 50%" }, at);
      // component exit (XR.exit): fade + scale down + blur, E.in, about 40% of an entrance; overlap the next entrance
      const exit = (s, at, o = {}) => tl.fromTo(s, { opacity: 1, scale: 1, y: 0, filter: BL(0) },
        { opacity: 0, scale: o.s || 0.95, y: o.y || 0, filter: BL(o.blur == null ? 12 : o.blur), duration: o.d || 0.2, ease: E.in, stagger: o.stagger || 0, transformOrigin: "50% 50%", immediateRender: false }, at);
      // list rows and small parts (XR.rows): a 16px rise with a light blur, staggered 0.06
      const rows = (s, at, o = {}) => enter(s, at, { y: 16, s: 1, d: 0.25, blur: 8, stagger: 0.06, ...o });
      // text or a label blurs in where it stands (XR.blur), no move; stagger 0.067 across several
      const blurIn = (s, at, o = {}) => tl.fromTo(s, { opacity: 0, filter: BL(o.blur || 8) }, { opacity: 1, filter: BL(0), duration: o.d || 0.2, ease: E.out, stagger: o.stagger == null ? 0.067 : o.stagger }, at);
      // chips, tags, badges, checks (XR.pop) as a blur pop: scale 0.6 -> 1 with a blur, E.out (the reel bans
      // overshoot, so no back.out spring); o = { from (0.6), d (0.22), stagger }
      const bpop = (s, at, o = {}) => tl.fromTo(s, { opacity: 0, scale: o.from || 0.6, filter: BL(8) },
        { opacity: 1, scale: 1, filter: BL(0), duration: o.d || 0.22, ease: E.out, stagger: o.stagger || 0, transformOrigin: "50% 50%" }, at);
      // swap one element for another on the same spot (XR.swap): the old blurs out, the new blurs in 0.08 s later
      const swap = (a, b, at) => {
        tl.fromTo(a, { opacity: 1, filter: BL(0) }, { opacity: 0, filter: BL(8), duration: 0.14, ease: E.in, immediateRender: false }, at);
        tl.fromTo(b, { opacity: 0, filter: BL(8) }, { opacity: 1, filter: BL(0), duration: 0.16, ease: E.out }, at + 0.08);
      };
      // number roll-up (XR.count): the text of sel counts from -> to over [a, b], en-US separators, tabular figures.
      // o = { dec (0), prefix, suffix, ease (E.outQ) }
      const count = (sel, from, to, a, b, o = {}) => {
        const el = document.querySelector(sel), pv = { v: from };
        const paint = () => { if (el) el.textContent = (o.prefix || "") + Number(pv.v).toLocaleString("en-US", { minimumFractionDigits: o.dec || 0, maximumFractionDigits: o.dec || 0 }) + (o.suffix || ""); };
        tl.fromTo(pv, { v: from }, { v: to, duration: Math.max(0.05, b - a), ease: o.ease || E.outQ, onUpdate: paint, onStart: paint }, a);
      };
      // world flip, out side (XR.whipOutScene): the whole scene (its .lift) whips up with a vertical smear: y -300,
      // scaleY 1.6, blur 18, fade, 0.18 s E.in. Call at D - 0.2 and return fade: false; the next scene calls whipIn + flash.
      const whipOut = (p, at, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { y: 0, scaleY: 1, opacity: 1, filter: BL(0) },
        { y: o.y || -300, scaleY: 1.6, opacity: 0, filter: BL(18), duration: 0.18, ease: E.in, transformOrigin: "50% 50%", immediateRender: false }, at);
      // world flip, in side (XR.whipInScene): the scene lands from below out of the smear: y 70, scaleY 1.3, blur 12
      // -> rest, 0.35 s E.out. Call at 0.02 (with flash at 0). o.sel = one element instead of the whole scene.
      const whipIn = (p, at, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { y: o.y || 70, scaleY: 1.3, opacity: o.fade === false ? 1 : 0, filter: BL(12) },
        { y: 0, scaleY: 1, opacity: 1, filter: BL(0), duration: o.d || 0.35, ease: E.out, transformOrigin: "50% 50%" }, at);
      // the world flip's one-frame mid-grey flash (#8a8a8a over the whole frame; put L.flashLayer(p) in the scene's over)
      const flash = (p, at = 0) => { tl.set("#" + p + "-fx", { opacity: 1 }, at); tl.to("#" + p + "-fx", { opacity: 0, duration: 0.1, ease: E.out }, at + 0.04); };
      // focus pull, out side (XR.focusOut): the scene blurs and grows a touch as it fades (scale 1.06, blur 14,
      // 0.35 s E.in). For a cut between two unrelated pictures in the same world (a 2D scene into a screenshot or 3D).
      const focusOut = (p, at, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { opacity: 1, scale: 1, filter: BL(0) },
        { opacity: 0, scale: o.s || 1.06, filter: BL(o.blur || 14), duration: o.d || 0.35, ease: E.in, transformOrigin: "540px 805px", immediateRender: false }, at);
      // focus pull, in side (XR.focusIn): the next scene comes into focus from scale 0.94 and blur 14, 0.3 s E.out
      const focusIn = (p, at = 0, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { opacity: 0, scale: o.s || 0.94, filter: BL(o.blur || 14) },
        { opacity: 1, scale: 1, filter: BL(0), duration: o.d || 0.3, ease: E.out, transformOrigin: "540px 805px" }, at);
      // zoom into an object (the explainer's "going inside a thing"): the scene's .lift scales up about the object
      // (pt = its centre in .lift px) until it fills the frame, blurring and fading out, 0.4 s E.in. The next
      // scene opens with zoomFrom. o = { k (3.2), d (0.4), blur (10) }
      const zoomInto = (p, at, pt, o = {}) => tl.fromTo("#" + p + "-lift", { scale: 1, opacity: 1, filter: BL(0) },
        { scale: o.k || 3.2, opacity: 0, filter: BL(o.blur || 10), duration: o.d || 0.4, ease: E.in, transformOrigin: pt[0] + "px " + pt[1] + "px", immediateRender: false }, at);
      // the inside emerges: the next scene grows out of the zoom from scale 0.86 and a blur, 0.35 s E.out (call at 0)
      const zoomFrom = (p, at = 0, o = {}) => tl.fromTo("#" + p + "-lift", { scale: o.s || 0.86, opacity: 0, filter: BL(o.blur || 10) },
        { scale: 1, opacity: 1, filter: BL(0), duration: o.d || 0.35, ease: E.out, transformOrigin: (o.pt ? o.pt[0] + "px " + o.pt[1] + "px" : "540px 805px") }, at);
      // move list (DESIGN.md 0.2): whip-off. What leaves whips off sideways with a heavy horizontal blur, 0.16 s E.in
      // (4-6 frames). Pair it with pushIn on what stays. o = { dir (-1 = left), x (700), d (0.16), blur (24) }
      const whipOff = (s, at, o = {}) => tl.fromTo(s, { x: 0, opacity: 1, filter: BL(0) },
        { x: (o.dir || -1) * (o.x || 700), opacity: 0, filter: BL(o.blur || 24), duration: o.d || 0.16, ease: E.in, stagger: o.stagger || 0, immediateRender: false }, at);
      // move list: push-in. The scene's .lift pushes toward pt (in .lift px) up to 1.3x, E.cam, then holds there.
      // o = { s (1.15, capped at 1.3), d (0.45), from (1) }. Not on a scene that also zooms or whips its .lift at the same time.
      const pushIn = (p, at, pt, o = {}) => tl.fromTo("#" + p + "-lift", { scale: o.from || 1 },
        { scale: Math.min(o.s || 1.15, 1.3), duration: o.d || 0.45, ease: E.cam, transformOrigin: pt[0] + "px " + pt[1] + "px", immediateRender: false }, at);
      // move list: scale dive. One continuous zoom through nested levels: levels = selectors, outermost first, each
      // drawn at rest at its own size and centred on its parent's focus point pts[i] (in .lift px). Level i grows by k
      // about pts[i] while level i+1 grows from 1/k to 1 and fades in at that point, so the zoom never stops or cuts.
      // o = { step (0.4 per level), k (4), back (true = pull-out: the same path reversed) }. No blur, no fade to black.
      const scaleDive = (levels, pts, at, o = {}) => {
        const k = o.k || 4, st = o.step || 0.4, n = levels.length - 1;
        for (let j = 0; j < n; j++) {
          const i = o.back ? n - 1 - j : j, t = at + j * st, a = levels[i], b = levels[i + 1], org = pts[i][0] + "px " + pts[i][1] + "px";
          const ez = j === 0 && n > 1 ? E.in : j === n - 1 ? E.out : "none";
          if (!o.back) {
            tl.fromTo(a, { scale: 1, opacity: 1 }, { scale: k, opacity: 0, duration: st, ease: ez, transformOrigin: org, immediateRender: false }, t);
            tl.fromTo(b, { scale: 1 / k, opacity: 0 }, { scale: 1, opacity: 1, duration: st, ease: ez, transformOrigin: org }, t);
          } else {
            tl.fromTo(b, { scale: 1, opacity: 1 }, { scale: 1 / k, opacity: 0, duration: st, ease: ez, transformOrigin: org, immediateRender: false }, t);
            tl.fromTo(a, { scale: k, opacity: 0 }, { scale: 1, opacity: 1, duration: st, ease: ez, transformOrigin: org }, t);
          }
        }
      };`;
// HELPERS as it goes into every scene: the comment lines dropped (HyperFrames' lint warns above 300 lines a
// composition, and every scene carries the helpers). api.mjs documents the helpers from HELPERS' comments.
const HELPERS_RUN = HELPERS.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");

// lift: vertical offset that centres the scene's art in the grid field (y 170 -> 1305)
const LIMES = [T.lime, T.limeL, T.limeR].map((c) => `fill="${c}"`);
const limeEdges = (m) => m.replace(/<(polygon|rect|circle|path)[^>]*>/g, (el) =>
  LIMES.some((f) => el.includes(f)) ? el.split(`stroke="${T.ink}"`).join(`stroke="${T.on}"`) : el);
function scene(o) { return limeEdges(sceneRaw(o)); }
// stage scale: every scene's stage (camera + screen layer) is drawn STAGE_K larger about the field centre (540, 805).
// Since the SmoovPlay reel it is 1 (the user wanted wider side margins: art in x 58..1022 on screen, 58 px from each
// edge, instead of the Replica reel's 1.07 that filled x 24..1056), so .lift coords are screen coords. Every scene
// shares it, so match cuts line up; captions and the bg (grid, scene bars) are never scaled (DESIGN.md 4). Cameras
// don't push in (plan defaults s 1).
const STAGE_K = 1.0;
// a rect [x, y, w, h] in .lift coords that covers the whole 1080 x 1920 screen (lift 0, camera at rest): full-bleed shots
const fullBleed = () => [540 - 540 / STAGE_K, 805 - 805 / STAGE_K, 1080 / STAGE_K, 1920 / STAGE_K].map(r3);
// the world flip's flash layer (DESIGN.md 7 "Explainer transitions"): a full-frame mid-grey #8a8a8a sheet, hidden
// until flash(p, at) fires it for one frame. Put it in the receiving scene's over (it covers the whole frame).
// ids: #<p>-fx · starts: hidden (opacity 0); flash(p, 0) shows it for one frame and fades it
const flashLayer = (p) => `<div id="${p}-fx" data-layout-ignore data-layout-allow-overlap style="position:absolute;left:${r3(540 - 540 / STAGE_K)}px;top:${r3(805 - 805 / STAGE_K)}px;width:${r3(1080 / STAGE_K)}px;height:${r3(1920 / STAGE_K)}px;background:#8a8a8a;opacity:0;z-index:20"></div>`;
// over: HTML in the stage's screen layer (above the camera; morph frames of cross-cut handoffs live here).
// cam: { s, x, y, t0, t1 } = one eased camera move to (scale s, offset x/y) over local t0..t1 (default: a 6px rise settled within SETTLE; the stage is already drawn STAGE_K larger, so no scale push).
// fade: false for scenes that hand off to the next one through a match cut (nothing to clear: the cut is the transition).
function sceneRaw({ id, p, dur, lift, svg, html = "", anim, over = "", cam, fade = true }) {
  const c = cam ? camOf(cam) : null;
  const camAnim = c
    ? `      // camera: one slow eased move, settled before the handoff starts
      tl.fromTo("#${p}-cam", { scale: 1, x: 0, y: 0 }, { scale: ${c.s}, x: ${c.x}, y: ${c.y}, duration: ${r3((cam.t1 == null ? dur : cam.t1) - (cam.t0 || 0))}, ease: E.cam }, ${cam.t0 || 0});`
    : `      // short eased push at the start, then still (a push across the whole scene makes thin outlines shimmer)
      tl.fromTo("#${p}-cam", { y: 0 }, { y: -6, duration: Math.min(D, ${SETTLE}), ease: E.cam }, 0);`;
  return `<template>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
  <script src="assets/js/motion-blur.js"></script>
  <style>${CSS}  </style>
  <div id="root" data-composition-id="${id}" data-start="0" data-duration="${dur}" data-width="1080" data-height="1920">
    <div id="${p}-stage" class="clip stage" data-layout-allow-overflow ${/<video/.test(html) ? "" : `data-start="0" data-duration="${dur}" data-track-index="1" `}style="transform:scale(${STAGE_K});transform-origin:540px 805px">
      <div id="${p}-cam" class="cam">
        <div id="${p}-lift" class="lift" style="top:${lift}px">
        <svg id="${p}-art" class="art" viewBox="0 0 1080 1920">${svg}</svg>
        ${html}
        </div>
      </div>
      <div id="${p}-over" class="over">${over}</div>
    </div>
  </div>
  <script>
    (function () {
      const D = ${dur};
      const tl = gsap.timeline({ paused: true });${HELPERS_RUN}
${anim}
${camAnim}${fade ? `
      // quick clear at the end (grid stays)
      tl.to("#${p}-cam", { opacity: 0, duration: 0.25, ease: E.in }, D - 0.25);` : ""}
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
}

// ---------- word cues ----------
// Scene objects come from build-scenes.cjs: { id, p, n, line, start, dur, words, at(word, nth) }.
// at() returns the scene-local time of the nth spoken occurrence of `word` (case/punctuation-insensitive),
// so every pop lands on its word. It throws if the word is missing, so a script edit never silently desyncs.
const keyOf = (w) => String(w).toLowerCase().replace(/[^a-z0-9]/g, "");
function makeCues(all, sc) {
  const own = all.filter((w) => w.line === sc.line);
  sc.words = own.map((w) => ({ text: w.text, t: +(w.start - sc.start).toFixed(3), end: +(w.end - sc.start).toFixed(3) }));
  sc.at = (word, nth = 0) => {
    const k = keyOf(word);
    const hits = own.filter((w) => keyOf(w.text) === k);
    if (!hits[nth]) throw new Error(`${sc.id}: word "${word}" (#${nth}) not in line "${sc.line}"`);
    return +(hits[nth].start - sc.start).toFixed(3);
  };
  return sc;
}

// ---------- fixed CTA scene (DESIGN.md 6.1) ----------
// CTA mode from reel.json cta: { cm: comment mode?, kw: the keyword (upper case), word: the word that starts beat B }.
// mode "comment" (default) reads the keyword from the CTA line (Comment "SEND" ...) unless cta.keyword is set.
function ctaMode(sc, cfg) {
  const cm = (cfg.mode || "comment") === "comment";
  let kw = cfg.keyword;
  // sc.line is the line KEY ("cta"), so the keyword comes from the scene's spoken words (they keep the script's quotes):
  // Comment "CODE" ... -> CODE; without quotes, the word right after "Comment"
  if (cm && !kw) {
    const said = [sc.line, (sc.words || []).map((w) => w.text).join(" ")].map((x) => String(x || ""));
    for (const t of said) { const m = t.match(/comment\s+["“'‘]([^"”'’]+)["”'’]/i); if (m) { kw = m[1]; break; } }
    if (!kw) { const ws = sc.words || [], i = ws.findIndex((w) => /^comment$/i.test(String(w.text).replace(/[^\w]/g, ""))); if (i >= 0 && ws[i + 1]) kw = String(ws[i + 1].text).replace(/[^\w-]/g, "") || null; }
  }
  if (cm && !kw) throw new Error(`${sc.id}: CTA mode "comment" needs a keyword: put Comment "KEYWORD" in the CTA line or set reel.json cta.keyword (or cta.mode "follow")`);
  return { cm, kw: cm ? String(kw).toUpperCase() : null, word: cfg.follow || (cm ? "comment" : "follow") };
}
// the CTA's beat-B rows: [urlTop, ftTop, btnTop] (comment mode has no URL row, so the line and button move up)
const ctaRows = (RH, cm) => { const u = 370 + RH + 5 + 48; return cm ? [u, u + 12, u + 124] : [u, u + 102, u + 214]; };
// cfg: { url, trust: [{ text, kind: "x" | undefined, word }...] (all but the last go on top, the last under the device),
//        device?: (id, ox, oy) => svg  (default laptop; false = no device), glyph?: laptop screen glyph fn or a GLYPHS name ("merge" | "fan"), shotH?: crop height of repo-header.png at 2560 wide,
//        mode?: "comment" (default) | "follow", keyword?: the Comment keyword (default: read from the CTA line,
//        Comment "SEND" ...), follow?: the word that starts beat B (default "comment" / "follow") }
// mode "comment" (DESIGN.md 6.1, the channel's default since FreeLLMAPI): repo window, "Comment KEYWORD" with the lime
// underline under the keyword, and the cursor clicks Comment -> Commented; no URL plate (the link goes out by DM).
// mode "follow": the v3 layout, URL plate + "Follow for more useful tools" + Follow -> Following.
// The last trust item may carry code: ["line", ...] (e.g. the install command): beat A then moves up to make room
// and a Terminal window under that plate types the lines in while its sentence is spoken.
function ctaScene(sc, cfg) {
  const { p, dur } = sc, at = sc.at;
  const items = cfg.trust || [];
  const top = items.slice(0, -1), bottom = items[items.length - 1];
  const RW = 964 - 5, RH = Math.round((RW * (cfg.shotH || 1300)) / 2560);
  const M = ctaMode(sc, cfg), [urlTop, ftTop, btnTop] = ctaRows(RH, M.cm);
  const r2 = (n) => Math.round(n * 100) / 100;
  // beat A: trust plates pop on their words, the device sits between them
  // (device: false drops the device; all plates stack, then the code window if any, centred in the field)
  let anim = "", prev = -1;
  const noDev = cfg.device === false, code = bottom && bottom.code;
  const FS = noDev ? 28 : 24, LH = noDev ? 40 : 34, codeH = code ? 46 + 30 + code.length * LH : 0;
  const stackH = items.length * 90 - 22 + (code ? 30 + codeH : 0);
  const y0 = noDev ? Math.round(805 - stackH / 2) : code ? 310 : 400;        // laptop spans oy-208 .. oy+252
  const pcY = noDev ? y0 + top.length * 90 : code ? 968 : 1090, codeY = pcY + (noDev ? 98 : 82);
  const htmlA = top.map((it, i) => plate(`${p}-n${i + 1}`, 290, y0 + i * 90, 500, it.text, it.kind)).join("") +
    (bottom ? plate(`${p}-pc`, 290, pcY, 500, bottom.text, bottom.kind) : "") +
    (code ? appWin(`${p}-code`, 190, codeY, 700, codeH, "Terminal",
      code.map((l, i) => `<div id="${p}-cl${i}" class="code" style="left:26px;top:${62 + i * LH}px;font-size:${FS}px">${l}</div>`).join("")) : "");
  top.forEach((it, i) => {
    const s = r2(Math.max(0.05, at(it.word) - 0.3, prev + 0.3));
    anim += `
      slide("#${p}-n${i + 1}", ${s}, -40, 0); pop("#${p}-n${i + 1}-tag", ${r2(s + 0.3)});`;
    prev = s;
  });
  const dev = r2(Math.max(0.05, prev + (noDev ? 0.3 : 0.7)));
  let svgA = `<g id="${p}-ga"></g>`;
  if (!noDev) {
    svgA = `<g id="${p}-ga">${(cfg.device || ((id, x, y) => laptop(id, x, y, cfg.glyph)))(`${p}-laptop`, 470, code ? 696 : 800)}</g>`;
    anim += `
      slide("#${p}-laptop", ${dev});`;
    if (!cfg.device) anim += `
      draw("#${p}-laptop-gl", ${r2(dev + 0.4)}, 0.6);`;
  }
  if (bottom) {
    const s = r2(Math.max(at(bottom.word) - 0.28, noDev ? prev + 0.3 : dev + 0.5));
    anim += `
      slide("#${p}-pc", ${s}, -40, 0); pop("#${p}-pc-tag", ${r2(s + 0.28)});`;
    if (code) {
      const c = r2(Math.max(noDev ? prev + 0.3 : dev + 0.2, s - 0.4));
      anim += `
      tl.fromTo("#${p}-code", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${c});`;
      code.forEach((_, i) => { anim += `
      tl.fromTo("#${p}-cl${i}", { x: -12, opacity: 0 }, { x: 0, opacity: 1, duration: 0.18, ease: "power2.out" }, ${r2(c + 0.3 + i * 0.16)});`; });
    }
  }
  // beat B: repo, URL (follow mode), the CTA line, the Comment / Follow button gets clicked
  const B = r2(at(M.word) + 0.02);
  if (dur < B + 2.6) throw new Error(`${sc.id}: scene too short for the ${M.cm ? "comment" : "follow"} click (dur ${dur}, needs ${r2(B + 2.6)})`);
  const htmlB =
    `<div id="${p}-repo" class="win" style="left:58px;top:370px;width:964px;height:${RH + 5}px">` +
    `<img src="${cfg.shot || "assets/shots/repo-header.png"}" alt="" style="position:absolute;left:0;top:0;width:${RW}px;height:${RH}px"></div>` +
    (M.cm ? "" : `<div class="ctr" style="top:${urlTop}px"><div id="${p}-url" class="url">${cfg.url}</div></div>`) +
    `<div class="ctr" style="top:${ftTop}px"><div id="${p}-ft" class="ftxt">${M.cm ? "Comment " : "Follow for more "}<span class="hl"><i id="${p}-ul"></i><b>${M.cm ? M.kw : "useful tools"}</b></span></div></div>` +
    `<div id="${p}-btn" class="btn" style="left:330px;top:${btnTop}px">` +
    `<div id="${p}-bA" class="bst on"><svg width="58" height="40" viewBox="0 0 58 40">${tagInner("plus")}</svg><span>${M.cm ? "Comment" : "Follow"}</span></div>` +
    `<div id="${p}-bB" class="bst off"><svg width="58" height="40" viewBox="0 0 58 40">${tagInner()}</svg><span>${M.cm ? "Commented" : "Following"}</span></div></div>` +
    `<svg id="${p}-cur" class="cursor" width="46" height="62" viewBox="0 0 46 62" style="left:700px;top:${btnTop + 62}px">${POINTER}</svg>`;
  const b = (d) => r2(B + d);
  anim += `
      tl.to(q("#${p}-a, #${p}-ga"), { opacity: 0, duration: 0.25, ease: "power1.in" }, ${b(-0.22)});
      gsap.set(q("#${p}-b, #${p}-gb"), { opacity: 0 });
      tl.set(q("#${p}-b, #${p}-gb"), { opacity: 1 }, ${B});
      tl.fromTo("#${p}-repo", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, ${b(0.03)});${M.cm ? "" : `
      fadeUp("#${p}-url", ${b(0.28)}, 14, 0.35);`}
      fadeUp("#${p}-ft", ${b(0.48)}, 16, 0.4);
      wipe("#${p}-ul", ${b(0.88)}, 0.4);
      tl.fromTo("#${p}-btn", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.4, ease: "power2.out" }, ${b(1.03)});
      tl.fromTo("#${p}-cur", { x: 170, y: 140, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, ${b(1.33)});
      tl.to("#${p}-cur", { scale: 0.88, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut", transformOrigin: "0% 0%" }, ${b(1.98)});
      tl.to("#${p}-btn", { scale: 0.95, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, ${b(1.98)});
      tl.set("#${p}-bA", { opacity: 0 }, ${b(2.04)});
      tl.set("#${p}-bB", { opacity: 1 }, ${b(2.04)});
      pop("#${p}-bB svg", ${b(2.08)});`;
  return { lift: 0, svg: svgA, html: `<div id="${p}-a">${htmlA}</div><div id="${p}-b">${htmlB}</div>`, anim };
}

// the CTA's layout rects (the same geometry as ctaScene): n1 = the first trust plate (where a match cut lands; use
// L.ctaRects(reel.cta).n1 as the plan's R rect), pc = the last plate, code = its Terminal (or null), device = { ox, oy }
// (or null), repo = the repo window. All [x, y, w, h] in the CTA's .lift (lift 0).
function ctaRects(cfg) {
  const items = cfg.trust || [], top = items.slice(0, -1), bottom = items[items.length - 1];
  const RW = 964 - 5, RH = Math.round((RW * (cfg.shotH || 1300)) / 2560);
  const noDev = cfg.device === false, code = bottom && bottom.code;
  const LH = noDev ? 40 : 34, codeH = code ? 46 + 30 + code.length * LH : 0;
  const stackH = items.length * 90 - 22 + (code ? 30 + codeH : 0);
  const y0 = noDev ? Math.round(805 - stackH / 2) : code ? 310 : 400;
  const pcY = noDev ? y0 + top.length * 90 : code ? 968 : 1090, codeY = pcY + (noDev ? 98 : 82);
  const tops = top.map((_, i) => [290, y0 + i * 90, 500, 68]), pc = bottom ? [290, pcY, 500, 68] : null;
  return {
    tops, pc, n1: tops[0] || pc, code: code ? [190, codeY, 700, codeH] : null, LH, FS: noDev ? 28 : 24,
    device: noDev ? null : { ox: 470, oy: code ? 696 : 800 }, repo: [58, 370, 964, RH + 5], RW, RH,
  };
}
// v4 CTA (DESIGN.md 6.1 "v4 CTA motion"): ctaScene's layout and config (reel.json -> cta), plus a match cut in.
// o = { inbound: the plan's handoff into this scene (P.inbound("cta")), or null for no cut; cam: P.cam("cta") }.
// The handoff lands as the first trust plate (its name rises on its word); later plates wipe in on their words; the
// device slides in and its glyph draws; a Terminal (last item's code) wipes in on that item's word and types. On the
// comment / follow word everything clears and the Terminal's frame (else the first plate's) grows into the repo window,
// then "Comment KEYWORD" (mode "comment", the default; no URL) or the URL + "Follow for more useful tools" (mode
// "follow"), the underline and the button click (ctaMode: cfg.mode, cfg.keyword, cfg.follow).
// Scene file: module.exports = (L, s, reel) => { const P = require("./_plan.cjs"); return L.ctaCut(s, reel, { inbound: P.inbound("cta"), cam: P.cam("cta") }); };
function ctaCut(sc, reel, o = {}) {
  const { p, dur } = sc, at = sc.at, cfg = reel.cta || {}, h = o.inbound || null;
  const R = ctaRects(cfg), items = cfg.trust || [], top = items.slice(0, -1), bottom = items[items.length - 1];
  if (!items.length) throw new Error(`${sc.id}: reel.json cta.trust is empty`);
  if (h && h.B.some((v, i) => Math.abs(v - R.n1[i]) > 0.5))
    throw new Error(`${sc.id}: the inbound handoff lands on [${h.B}], but the first trust plate is [${R.n1}]: use L.ctaRects(reel.cta).n1 as its rect in _plan.cjs`);
  const code = bottom.code, noDev = !R.device;
  const plates = [...top.map((it, i) => ({ it, id: `${p}-n${i + 1}`, r: R.tops[i] })), { it: bottom, id: `${p}-pc`, r: R.pc }];
  const M = ctaMode(sc, cfg), [urlTop, ftTop, btnTop] = ctaRows(R.RH, M.cm);
  const ftWords = M.cm
    ? `${kword("Comment")} <span class="hl"><i id="${p}-ul"></i><b>${M.kw.split(/\s+/).map(kword).join(" ")}</b></span>`
    : `${["Follow", "for", "more"].map(kword).join(" ")} <span class="hl"><i id="${p}-ul"></i><b>${kword("useful")} ${kword("tools")}</b></span>`;
  const htmlA = plates.map((x) => plate(x.id, x.r[0], x.r[1], 500, x.it.text, x.it.kind)).join("") +
    (code ? appWinC(`${p}-code`, ...R.code, "Terminal",
      code.map((l, i) => `<div class="code" style="left:26px;top:${62 + i * R.LH}px;font-size:${R.FS}px">${typed(`${p}-cl${i}`, l)}</div>`).join("")) : "");
  const svgA = `<g id="${p}-ga">${noDev ? "" : (typeof cfg.device === "function" ? cfg.device : (id, x, y) => laptop(id, x, y, cfg.glyph))(`${p}-laptop`, R.device.ox, R.device.oy)}</g>`;
  const htmlB =
    `<div id="${p}-repo" class="win" style="left:58px;top:370px;width:964px;height:${R.RH + 5}px">` +
    `<img id="${p}-shot" src="${cfg.shot || "assets/shots/repo-header.png"}" alt="" style="position:absolute;left:0;top:0;width:${R.RW}px;height:${R.RH}px"></div>` +
    (M.cm ? "" : `<div class="ctr" style="top:${urlTop}px"><div id="${p}-url" class="url">${reel.url || cfg.url}</div></div>`) +
    `<div class="ctr" style="top:${ftTop}px"><div id="${p}-ft" class="ftxt">${ftWords}</div></div>` +
    `<div id="${p}-btn" class="btn" style="left:330px;top:${btnTop}px">` +
    `<div id="${p}-bA" class="bst on"><svg width="58" height="40" viewBox="0 0 58 40">${tagInner("plus")}</svg><span>${M.cm ? "Comment" : "Follow"}</span></div>` +
    `<div id="${p}-bB" class="bst off"><svg width="58" height="40" viewBox="0 0 58 40">${tagInner()}</svg><span>${M.cm ? "Commented" : "Following"}</span></div></div>` +
    `<svg id="${p}-cur" class="cursor" width="46" height="62" viewBox="0 0 46 62" style="left:700px;top:${btnTop + 62}px">${POINTER}</svg>`;
  const land = h ? h.inDur : 0;
  // beat A: the first plate is the landing (only its name rises), the rest wipe in on their words; device between them
  let anim = h ? `${morphCode(`${p}-mf`, h, "in", 0, `#${plates[0].id}`)}
      gsap.set("#${plates[0].id} .pw", { yPercent: 110 });` : "";
  anim += `
      drift("#${p}-a", ${r2(land)}, ${SETTLE}, -8);`;
  let prev = land - 0.25;
  const tagAt = (t, w) => r2(Math.max(t + 0.3, at(w)));
  const plateCode = (x, i, after) => {
    const t = r2(Math.max(land + 0.02, at(x.it.word) - 0.3, after + 0.3));
    const tag = x.it.kind === "none" ? "" : ` pop("#${x.id}-tag", ${tagAt(t, x.it.word)});`;
    return { t, code: (i === 0 && h ? `
      tl.fromTo("#${x.id} .pw", { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: E.out, immediateRender: false }, ${t});` : `
      plateIn("#${x.id}", ${t});`) + tag };
  };
  plates.slice(0, -1).forEach((x, i) => { const c = plateCode(x, i, prev); anim += c.code; prev = c.t; });
  if (!noDev) {
    const dev = r2(Math.max(land + 0.1, prev + 0.4));
    anim += `
      slide("#${p}-laptop", ${dev});` + (typeof cfg.device === "function" ? "" : `
      draw("#${p}-laptop-gl", ${r2(dev + 0.4)}, 0.6);`);
    prev = dev + 0.2;
  }
  { const c = plateCode(plates[plates.length - 1], plates.length - 1, prev); anim += c.code; prev = c.t; }
  if (code) {
    const tTerm = r2(Math.max(prev + 0.1, at(bottom.word) - 0.02)), tCode = r2(tTerm + 0.2);
    anim += `
      wipeIn("#${p}-code", ${tTerm}, 0.45);` + code.map((_, i) => `
      type("#${p}-cl${i}", ${r2(tCode + i * 0.1)}, 0.006);`).join("");
  }
  // beat B: on the follow word everything clears; the Terminal's frame (else the first plate's) grows into the repo window
  const B = r2(at(M.word) + 0.02), gDur = 0.5, tRepo = r2(B + gDur), b = (d) => r2(B + d);
  if (dur < B + 2.8) throw new Error(`${sc.id}: scene too short for the ${M.cm ? "comment" : "follow"} click (dur ${dur}, needs ${r2(B + 2.8)})`);
  const src = code ? R.code : R.n1, srcSel = code ? `#${p}-code` : `#${plates[0].id}`;
  const others = plates.filter((x) => code || x !== plates[0]).map((x) => `#${x.id}`);
  anim += (others.length ? `
      wipeOut(q("${others.join(", ")}"), ${b(-0.36)}, 0.26, 0.05);` : "") + (noDev ? "" : `
      away("#${p}-ga", ${b(-0.36)}, -24, 0.3);`) + (code ? `
      wipeOut("#${p}-code-c", ${b(-0.14)}, 0.14);` : `
      tl.fromTo("${srcSel} .pw", { yPercent: 0 }, { yPercent: -110, duration: 0.26, ease: E.in, immediateRender: false }, ${b(-0.34)});` +
      (plates[0].it.kind === "none" ? "" : ` unpop("${srcSel}-tag", ${b(-0.34)});`)) + `
      mfSet("${p}-mi", ${js(src)}); gsap.set(q("#${p}-mi, #${p}-b"), { opacity: 0 });
      tl.set("${srcSel}", { opacity: 0 }, ${B}); tl.set("#${p}-mi", { opacity: 1 }, ${B});
      morph("${p}-mi", ${js(src)}, ${js(R.repo)}, ${B}, ${gDur}, E.inOut);
      tl.set("#${p}-mi", { opacity: 0 }, ${tRepo}); tl.set("#${p}-b", { opacity: 1 }, ${tRepo});
      gsap.set("#${p}-cur", { opacity: 0 });
      wipeIn("#${p}-shot", ${tRepo}, 0.55);${M.cm ? "" : `
      wipeIn("#${p}-url", ${b(0.6)}, 0.45);`}
      kin("#${p}-ft", ${b(0.72)}, 0.09, 0.55);
      wipe("#${p}-ul", ${b(1.1)}, 0.42);
      wipeIn("#${p}-btn", ${b(1.2)}, 0.42);
      // the cursor glides in on a gentle arc and clicks Comment (or Follow)
      tl.set("#${p}-cur", { opacity: 1 }, ${b(1.5)});
      tl.fromTo("#${p}-cur", { x: 170 }, { x: 0, duration: 0.7, ease: E.out }, ${b(1.5)});
      tl.fromTo("#${p}-cur", { y: 150 }, { y: 0, duration: 0.7, ease: E.outQ }, ${b(1.5)});
      tl.to("#${p}-cur", { scale: 0.88, duration: 0.08, yoyo: true, repeat: 1, ease: E.inOut, transformOrigin: "0% 0%" }, ${b(2.2)});
      tl.to("#${p}-btn", { scale: 0.96, duration: 0.08, yoyo: true, repeat: 1, ease: E.inOut }, ${b(2.2)});
      tl.set("#${p}-bA", { opacity: 0 }, ${b(2.26)}); tl.set("#${p}-bB", { opacity: 1 }, ${b(2.26)});
      pop("#${p}-bB svg", ${b(2.3)});`;
  return {
    lift: 0, cam: o.cam, svg: svgA,
    html: `<div id="${p}-a">${htmlA}</div><div id="${p}-b">${htmlB}</div>` + mframe(`${p}-mi`),
    over: h ? mframe(`${p}-mf`) : "", anim,
  };
}
// placeholder for a scene whose file doesn't exist yet (shows up in preview so nothing is forgotten)
const todoScene = (sc) => ({
  lift: 0, html: "",
  svg: label(`${sc.p}-todo`, 540, 805, [`TODO: ${sc.id.toUpperCase()}`], { a: "middle" }),
  anim: `\n      fadeUp("#${sc.p}-todo", 0.1);`,
});

// ---------- more objects + motion (Paseo reel) ----------
// screen frame: a bare 2.5px ink outline (no title bar: DESIGN.md 5.7) whose inside is a viewport (#id-v, overflow
// hidden) holding one or more screens (#sid, absolute, top-left).
// A screen = { id, src, w, h, x?, y?, inner?, attr? }: inner = extra HTML that moves with it (trim boxes that zoom with the
// shot); attr = extra attributes (MB() for screens that push). #id-o = a fixed layer over the screens (o.over: trim boxes
// that don't zoom). The viewport sits in #id-c, so wipeOut("#id-c") leaves the bare outline for a morph frame.
// Viewport size: (w - 5) x (h - 5).
// ids: #id (.win), #id-c (wipe layer), #id-v (viewport), #id-o (fixed over layer), each screen #<sid> · starts: visible
const screenWin = (id, x, y, w, h, screens, o = {}) => {
  const vw = w - 5, vh = h - 5;
  return `<div id="${id}" class="win" ${o.attr || ""} style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div id="${id}-c" class="wc">` +
    `<div id="${id}-v" style="position:absolute;left:0;top:0;width:${vw}px;height:${vh}px;overflow:hidden;background:${T.g900}">` +
    screens.map((sc) => `<div id="${sc.id}" ${sc.attr || ""} data-layout-allow-overlap style="position:absolute;left:${sc.x || 0}px;top:${sc.y || 0}px;width:${sc.w}px;height:${sc.h}px">` +
      `<img src="${sc.src}" alt="" data-layout-allow-overlap style="position:absolute;left:0;top:0;width:${sc.w}px;height:${sc.h}px">${sc.inner || ""}</div>`).join("") +
    `<div id="${id}-o" data-layout-allow-overlap style="position:absolute;inset:0">${o.over || ""}</div></div>` +
    `</div></div>`;
};
// screen size for a shot of aspect ar in a viewport vw x vh: "width" fills the width (crops the bottom), "cover" fills both
const fitShot = (ar, vw, vh, mode = "width") => {
  if (mode === "cover" && vw / vh < ar) return [Math.round(vh * ar), vh];
  return [vw, Math.round(vw / ar)];
};
// bare framed shot (a phone screen, a logo tile): .win box (2.5px ink edge) with the image (#id-i) filling it, in #id-c.
// pad = inset of the image as a fraction of the box (logo tiles; the image keeps its aspect).
// ids: #id (.win), #id-c (wipe layer), #id-i (img) · starts: visible
const shotBox = (id, x, y, w, h, src, o = {}) => {
  const pad = o.pad || 0, iw = w - 5, ih = h - 5;
  return `<div id="${id}" class="win" ${o.attr || ""} style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div id="${id}-c" class="wc">` +
    `<img id="${id}-i" src="${src}" alt="" data-layout-allow-overlap style="position:absolute;left:${r1(iw * pad)}px;top:${r1(ih * pad)}px;width:${r1(iw * (1 - 2 * pad))}px;height:${r1(ih * (1 - 2 * pad))}px${pad ? ";object-fit:contain" : ""}">` +
    (o.inner || "") + `</div></div>`;
};
// agent window: its logo, placeholder rows, a lime progress bar (#id-pf, grows with scaleX); contents in #id-c
// ids: #id, #id-c, lime bar #id-pf (full width: tween scaleX 0 -> 1) · starts: visible
const agentWin = (id, x, y, w, h, title, logo, o = {}) => {
  const lx = o.lx ?? (o.logo === false ? 22 : 96);
  const rows = (o.lines || [0.8, 0.62, 0.7]).filter((f, i) => 70 + i * 34 + 16 < h - 66)
    .map((f, i) => `<div class="win-ph${i ? " lt" : ""}" style="left:${lx}px;top:${70 + i * 34}px;width:${Math.round((w - lx - 26) * f)}px;height:16px"></div>`).join("");
  return appWinC(id, x, y, w, h, title,
    (o.logo === false ? "" : `<img src="assets/logos/${logo}.svg" alt="" style="position:absolute;left:22px;top:66px;width:56px;height:56px">`) + rows + (o.extra || "") +
    `<div class="pbar" style="left:22px;right:22px;bottom:22px;height:28px"><div id="${id}-pf" class="pfill"></div></div>`, o);
};

// branch rails: a git graph. trunk = path d, branches = [d, ...] (neutral tubes that draw on, each with a lime twin
// #id-g<i> that draws over it when changes flow down it), nodes = [[x, y], ...] commit dots #id-n<k> that pop as the trim passes.
// ids: trunk #id-t, branches #id-b<i>, lime twins #id-g<i>, commit dots #id-n<k> · starts: all visible and drawn; draw() / pop() them in
const rails = (id, trunk, branches, nodes) =>
  `<g id="${id}">` + dtube(`${id}-t`, trunk, { w: 12 }) +
  branches.map((d, i) => dtube(`${id}-b${i}`, d, { w: 12 })).join("") +
  branches.map((d, i) => dtube(`${id}-g${i}`, d, { w: 12, fill: T.lime })).join("") +
  nodes.map(([x, y], k) => `<circle id="${id}-n${k}" cx="${x}" cy="${y}" r="14" fill="${T.hi}" stroke="${T.ink}" stroke-width="2.5"/>`).join("") + `</g>`;
// dimension line: a measured span with end ticks; the line (#id-l0/l1) trims out from its centre, the ticks (#id-a/b) pop
// ids: half lines #id-l0/l1, ticks #id-a/b · starts: lines hidden (dashoffset 1), ticks visible; draw() the lines, pop() the ticks
const dimLine = (id, x1, x2, y, tick = 20) => {
  const m = r1((x1 + x2) / 2), p = (k, d) => `<path id="${id}-${k}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${d}" fill="none" stroke="${T.ink}" stroke-width="2.5" stroke-linecap="square"/>`;
  return `<g id="${id}">${p("l0", `M${m} ${y} H${x1}`)}${p("l1", `M${m} ${y} H${x2}`)}` +
    `<path id="${id}-a" d="M${x1} ${y - tick} V${y + tick}" stroke="${T.ink}" stroke-width="2.5"/><path id="${id}-b" d="M${x2} ${y - tick} V${y + tick}" stroke="${T.ink}" stroke-width="2.5"/></g>`;
};

// ---- timeline code builders (strings for a scene's anim) ----
// stretch tether: a live tube (and the pulses riding it) re-routes as the thing it is tied to moves. Every path under
// the selectors gets its d tweened A -> B (same command structure, so GSAP interpolates each number).
const stretch = (sels, dA, dB, at, dur, ease = "E.inOut") =>
  `tl.fromTo(q("${sels}"), { attr: { d: "${dA}" } }, { attr: { d: "${dB}" }, duration: ${dur}, ease: ${ease}, immediateRender: false }, ${r2(at)});`;
// detail lens: a trim box draws on a region of a shot (box = an hlTrim id), then a morph frame (mf, an mframe in .lift)
// lifts out of that region and opens into the inset (a shotBox showing the region magnified), which appears as the
// frame lands, its image settling from a slight push. src / dst = [x, y, w, h] in .lift coords.
const lensIn = (box, mf, inset, src, dst, at, dur = 0.45) => `
      draw(q("#${box} path"), ${r2(at)}, 0.4);
      mfSet("${mf}", ${js(src)}); gsap.set(q("#${mf}, #${inset}"), { opacity: 0 });
      tl.set("#${mf}", { opacity: 1 }, ${r2(at + 0.3)});
      morph("${mf}", ${js(src)}, ${js(dst)}, ${r2(at + 0.3)}, ${dur}, E.inOut);
      tl.set("#${mf}", { opacity: 0 }, ${r2(at + 0.3 + dur)}); tl.set("#${inset}", { opacity: 1 }, ${r2(at + 0.3 + dur)});
      tl.fromTo("#${inset}-i", { scale: 1.12 }, { scale: 1, duration: 0.6, ease: E.outQ, transformOrigin: "50% 50%" }, ${r2(at + 0.3 + dur)});`;
const lensOut = (box, inset, at) => `
      wipeOut("#${inset}", ${r2(at)}, 0.26);
      untrim(q("#${box} path"), ${r2(at + 0.08)}, 0.28);`;
// converge into a window: each item [sel, x, y, w] (CSS top-left and width of a square item in .lift) flies its centre
// to point pt, shrinking to scale k about its centre (the same origin pop() uses, so scrubbing never jumps) and
// accelerating in (E.in), staggered, and is hidden on arrival. Give the items MB() and static contents.
const converge = (items, pt, at, dur = 0.42, st = 0.05, k = 0.25) => items.map(([sel, x, y, w], i) => {
  const t = r2(at + i * st), dx = r2(pt[0] - (x + w / 2)), dy = r2(pt[1] - (y + w / 2));
  return `
      tl.fromTo("${sel}", { x: 0, y: 0, scale: 1 }, { x: ${dx}, y: ${dy}, scale: ${k}, duration: ${dur}, ease: E.in, transformOrigin: "50% 50%", immediateRender: false }, ${t});
      tl.set("${sel}", { opacity: 0 }, ${r2(t + dur)});`;
}).join("");
// screen push: screen a leaves left as screen b enters from the right (one eased move; give both MB())
const pushScreens = (a, b, vw, at, dur = 0.55) => `
      tl.fromTo("#${a}", { x: 0 }, { x: ${-vw}, duration: ${dur}, ease: E.inOut, immediateRender: false }, ${r2(at)});
      tl.fromTo("#${b}", { x: ${vw} }, { x: 0, duration: ${dur}, ease: E.inOut, immediateRender: false }, ${r2(at)});`;
// zoom inside a window: the screen scales about (ox, oy) (px in its own coords) while the frame stays put
const zoomIn = (sel, at, s, ox, oy, dur = 0.7, from = 1) =>
  `tl.fromTo("${sel}", { scale: ${from} }, { scale: ${s}, duration: ${dur}, ease: E.cam, transformOrigin: "${ox}px ${oy}px", immediateRender: false }, ${r2(at)});`;

// ---------- v5 (UncensoredAi reel): implode-to-a-seed cut and frame chrome (DESIGN.md 4 "Frame chrome", 7 "Implode") ----------
// The implode needs a seed (a spark: a lime dot with a ping ring) that the next scene draws its first lines away from,
// so the spark and its path sampler live here too.
// Path sampler: points evenly spaced by arc length along an SVG path d (M L H V C Z, absolute or relative). A spark's
// keyframes come from it, so the head sits exactly on the trim's front at every frame (both use the same ease over
// the same length).
function flatPath(d) {
  const tok = d.match(/[MLHVCZmlhvcz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [];
  let i = 0, cmd = "M", x = 0, y = 0, sx = 0, sy = 0;
  const pts = [], num = () => +tok[i++];
  while (i < tok.length) {
    if (/[a-z]/i.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase(), K = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (K === "M") { x = num() + ox; y = num() + oy; sx = x; sy = y; pts.push([x, y]); cmd = rel ? "l" : "L"; }
    else if (K === "L") { x = num() + ox; y = num() + oy; pts.push([x, y]); }
    else if (K === "H") { x = num() + ox; pts.push([x, y]); }
    else if (K === "V") { y = num() + oy; pts.push([x, y]); }
    else if (K === "C") {
      const a = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy], p0 = [x, y];
      for (let k = 1; k <= 40; k++) {
        const t = k / 40, u = 1 - t;
        pts.push([0, 1].map((j) => u * u * u * p0[j] + 3 * u * u * t * a[j] + 3 * u * t * t * a[2 + j] + t * t * t * a[4 + j]));
      }
      x = a[4]; y = a[5];
    } else if (K === "Z") { x = sx; y = sy; pts.push([x, y]); }
    else throw new Error(`flatPath: unsupported command ${cmd} in "${d}"`);
  }
  return pts;
}
function pathPts(d, n = 28) {
  const P = flatPath(d), cum = [0];
  for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const L = cum[cum.length - 1], out = [];
  for (let s = 0, k = 1; s <= n; s++) {
    const want = (L * s) / n;
    while (k < P.length - 1 && cum[k] < want) k++;
    const a = P[k - 1], b = P[k], seg = cum[k] - cum[k - 1] || 1, t = Math.min(1, Math.max(0, (want - cum[k - 1]) / seg));
    out.push([r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)]);
  }
  return out;
}
// spark: a lime dot with a dark edge (#id-d) and a ping ring (#id-r). It is the implode's seed, and after the cut it
// rides the front of the trims that grow out of the seed (sdraw), so the first object is drawn by that point.
// Place it in the same svg as the paths it draws.
// ids: #id, dot #id-d, ring #id-r · starts: hidden; sparkRun / sdraw / ping show it
const spark = (id) =>
  `<g id="${id}" data-layout-allow-overlap><circle id="${id}-r" r="7" fill="none" stroke="${T.ink}" stroke-width="2" opacity="0"/>` +
  `<circle id="${id}-d" r="7.5" fill="${T.lime}" stroke="${T.on}" stroke-width="2.5" opacity="0"/></g>`;
// code builders (strings for a scene's anim)
// the head runs path d from at to at + dur with the same ease as the trim (E.flow by default), then pings and hides
const sparkRun = (id, d, at, dur = 0.5, o = {}) => {
  const pts = pathPts(d), kf = {};
  pts.forEach((p, i) => { kf[r1((i / (pts.length - 1)) * 100) + "%"] = { x: p[0], y: p[1] }; });
  const end = r2(at + dur);
  return `
      gsap.set("#${id}", { x: ${pts[0][0]}, y: ${pts[0][1]} });
      tl.set("#${id}-d", { opacity: 1 }, ${r2(at)});
      tl.to("#${id}", { keyframes: { ...${js(kf)}, easeEach: "none" }, ease: ${o.ease || "E.flow"}, duration: ${dur} }, ${r2(at)});
      tl.set("#${id}-d", { opacity: 0 }, ${end});` + (o.ping === false ? "" : ping(id, end - 0.02));
};
// the ring opens round the head's position and fades (one ping, never a loop)
const ping = (id, at, r = 30) =>
  `
      tl.fromTo("#${id}-r", { attr: { r: 7 }, opacity: 0.9 }, { attr: { r: ${r} }, opacity: 0, duration: 0.45, ease: E.out, immediateRender: false }, ${r2(at)});`;
// draw a trim (a dtube's group, or any selector of pathLength="1" paths) led by a spark along d
const sdraw = (head, sel, d, at, dur = 0.5, o = {}) => `
      draw(q("${sel}"), ${r2(at)}, ${dur});` + sparkRun(head, d, at, dur, o);

// implode to a seed: the whole scene (its .lift) shrinks into one screen point and leaves a lime seed there, which
// the next scene grows its first line from (point -> line -> object). For a turn in the argument ("but here's the
// catch"). pt = screen point; lift and cam = this scene's lift and its camera state at the implode.
// ids: #<p>-sd (a spark in the screen layer) · starts: hidden; implode / seedIn place and show it
const seed = (p) => `<svg class="art" viewBox="0 0 1080 1920" data-layout-allow-overlap style="position:absolute;left:0;top:0">${spark(`${p}-sd`)}</svg>`;
const implode = (p, at, pt, lift, cam, dur = 0.36) => {
  const { s, x, y } = camOf(cam);
  const lx = r1(CAM_O[0] + (pt[0] - CAM_O[0] - x) / s), ly = r1(CAM_O[1] + (pt[1] - CAM_O[1] - y) / s - lift);
  return `
      tl.fromTo("#${p}-lift", { scale: 1 }, { scale: 0.015, duration: ${dur}, ease: E.in, transformOrigin: "${lx}px ${ly}px" }, ${r2(at)});
      tl.set("#${p}-lift", { opacity: 0 }, ${r2(at + dur)});
      gsap.set("#${p}-sd", { x: ${pt[0]}, y: ${pt[1]} });
      tl.fromTo("#${p}-sd-d", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.14, ease: E.out, transformOrigin: "50% 50%", immediateRender: false }, ${r2(at + dur - 0.12)});`;
};
// the receiving side: the seed sits at pt on frame 0 and pings, then (in the scene) its sparks draw away from it
const seedIn = (p, pt) => `
      gsap.set("#${p}-sd", { x: ${pt[0]}, y: ${pt[1]} });
      tl.set("#${p}-sd-d", { opacity: 1 }, 0); tl.set("#${p}-sd-d", { opacity: 0 }, 0.14);` + ping(`${p}-sd`, 0.02, 40);

// odometer digits: each digit is a masked column 0-9 0-9 that rolls (E.inOut) to its next value, so a number changes
// by rolling, not by a swap. Tabular figures, any font size; lh = line height in px.
// ids: #id-d<i>, one column per digit · starts: every column shows 0, not `value`: gsap.set("#id-d<i>", { y: -digit * lh }) first, or roll(..., first = true)
const odo = (id, value, lh) => String(value).split("").map((c, i) => /\d/.test(c)
  ? `<span class="km" data-layout-allow-overflow style="height:${lh}px;line-height:${lh}px"><span id="${id}-d${i}" data-layout-allow-overflow style="display:block">${Array.from({ length: 20 }, (_, k) => `<span style="display:block;height:${lh}px">${k % 10}</span>`).join("")}</span></span>`
  : `<span>${c}</span>`).join("");
// roll digits from value a to b (same length); each digit moves forward (9 -> 0 passes through 10)
const roll = (id, a, b, lh, at, dur = 0.5, first = false) => {
  const A = String(a), B = String(b);
  return B.split("").map((c, i) => {
    const da = +A[i], db = +c;
    if (!/\d/.test(c) || da === db) return "";
    const to = db < da ? db + 10 : db;
    return `
      tl.fromTo("#${id}-d${i}", { y: ${-da * lh} }, { y: ${-to * lh}, duration: ${dur}, ease: E.inOut${first ? "" : ", immediateRender: false"} }, ${r2(at)});` +
      (to >= 10 ? `
      tl.set("#${id}-d${i}", { y: ${-db * lh} }, ${r2(at + dur)});` : "");
  }).join("");
};

// frame chrome (bg composition): one segment per scene at the right of the chrome band that fills as the reel
// advances, like the margins of a technical manual's page. No accent; it never moves except on a cut.
function chrome(scenes, total) {
  const n = scenes.length;
  // no registration marks since the stage scale (they boxed the wider art in) and no frame number; the bars end at x 1056
  const SW = 26, SG = 6, sx0 = 1056 - (n * SW + (n - 1) * SG);
  const segs = scenes.map((_, i) => `<div style="position:absolute;left:${sx0 + i * (SW + SG)}px;top:1342px;width:${SW}px;height:5px;background:${T.rule}">` +
    `<div id="bg-sg${i}" style="position:absolute;inset:0;background:${T.ink};transform-origin:0% 50%;transform:scaleX(0)"></div></div>`).join("");
  const html = segs;
  let anim = `
      tl.fromTo("#bg-sg0", { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: E.out }, 0.05);`;
  scenes.forEach((sc, i) => {
    if (!i) return;
    anim += `
      tl.fromTo("#bg-sg${i}", { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: E.out }, ${r2(sc.start + 0.05)});`;
  });
  return { html, anim, total };
}

// ---------- build-time guards and planning (Harness2 reel) ----------
// Each helper here turns a mistake that used to surface only in a snapshot or a check warning into an error at build
// time, with the fix in the message.
// hold check for an in/out pair taken from two words: returns tout, or throws when out comes less than min s after in
// (a label that flashes, or an exit that cuts off its own entrance)
const hold = (tin, tout, min = 0.6, what = "element") => {
  if (!(tout >= tin + min - 1e-6)) throw new Error(`${what}: out at ${r2(tout)} is only ${r2(tout - tin)}s after in at ${r2(tin)} (needs ${min}s). Derive it as Math.max(nextWord, in + ${min}).`);
  return tout;
};
const wordCount = (lines) => (Array.isArray(lines) ? lines.join(" ") : String(lines)).trim().split(/\s+/).length;
// kinetic label in AND out as one call (anim code): the rise must finish, plus o.hold s (default 0.3), before the exit.
// n = the label's word count, or its lines (as passed to klabel). o = { st (0.05), dur (0.5), hold (0.3), ost (kout stagger) }
const kspan = (sel, n, tin, tout, o = {}) => {
  const k = typeof n === "number" ? n : wordCount(n), st = o.st == null ? 0.05 : o.st, dur = o.dur || 0.5;
  const end = r2(tin + (k - 1) * st + dur);
  hold(end, tout, o.hold == null ? 0.3 : o.hold, `label ${sel} (its rise ends at ${end})`);
  return `kin("${sel}", ${r2(tin)}, ${st}, ${dur}); kout("${sel}", ${r2(tout)}${o.ost != null ? `, ${o.ost}` : ""});`;
};
// plate whose name rolls from one value to another (DESIGN.md 7 "Value or state swap"); swapName(id, at) runs the roll.
// Both names share one mask and the longer one sets its width, so neither is clipped. kind = the tag shown with the
// first value ("none" = no tag); it pops out as the name rolls. kindTo (optional) = the tag the new value gets (e.g.
// "x" -> "check": CLUTTERED X rolls to CLEAN check); swapName pops it in as the roll lands. plateIn() rises only the
// first name (the second is marked data-swap-b), so the two never show at once. ids: #id-a (from), #id-b (to), #id-tag,
// #id-tag2 (kindTo).
// starts: shows `from` (and its tag); swapName(id, at) rolls it
const swapPlate = (id, x, y, w, from, to, kind, kindTo) => {
  const A = `<span id="${id}-a" class="pw">${from}</span>`, B = `<span id="${id}-b" class="pw" data-swap-b>${to}</span>`;
  const abs = (h) => h.replace(`class="pw"`, `class="pw" style="position:absolute;left:0;top:0;white-space:nowrap"`);
  const inner = from.length >= to.length ? A + abs(B) : B + abs(A);
  return `<div id="${id}" class="plate" style="left:${x}px;top:${y}px;width:${w}px"><span class="pt" style="position:relative">${inner}</span>` +
    (kind === "none" ? "" : `<svg id="${id}-tag" class="tag" width="58" height="40" viewBox="0 0 58 40">${tagInner(kind)}</svg>`) +
    (kindTo && kindTo !== "none" ? `<svg id="${id}-tag2" class="tag" width="58" height="40" viewBox="0 0 58 40" style="position:absolute;right:12px;top:11.5px;opacity:0">${tagInner(kindTo)}</svg>` : "") + `</div>`;
};
// screenshot region: rect [x, y, w, h] in the source image's own pixels (as read off the PNG) -> px in the shot as
// shown (srcW = the file's width, sw = its shown width from fitShot), and optionally after zoomIn(s, origin) inside its
// window. Use the result for hlTrim boxes (in the window's fixed over layer when the shot is zoomed).
const regionOf = (rect, srcW, sw, o = {}) => {
  const k = sw / srcW, s = o.zoom || 1, [ox, oy] = o.origin || [0, 0];
  return [r1(ox + (rect[0] * k - ox) * s), r1(oy + (rect[1] * k - oy) * s), r1(rect[2] * k * s), r1(rect[3] * k * s)];
};
// shapes for a scene's `boxes` (build-scenes checks them): a rect [x, y, w, h], or a convex outline [[x, y], ...].
// boundsOf = the rect round some points; hullOf = their convex outline; isoHull = the silhouette of an iso box
// make(ox, oy).box(x, y, z, w, d, h), a hexagon: use it for iso objects, whose rects overlap at the corners when the
// objects themselves don't. isoBounds = that box's rect.
const boundsOf = (pts) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [r1(Math.min(...xs)), r1(Math.min(...ys)), r1(Math.max(...xs) - Math.min(...xs)), r1(Math.max(...ys) - Math.min(...ys))];
};
function hullOf(pts) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of s) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = s.length - 1; i >= 0; i--) { const p = s[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)].map((p) => [r1(p[0]), r1(p[1])]);
}
const isoCorners = (ox, oy, x, y, z, w, d, h) => {
  const m = make(ox, oy), P = [];
  for (const a of [x, x + w]) for (const b of [y, y + d]) for (const c of [z, z + h]) P.push(m.P(a, b, c));
  return P;
};
const isoHull = (...a) => hullOf(isoCorners(...a));
const isoBounds = (...a) => boundsOf(isoCorners(...a));
// footprint of a lib object placed at (ox, oy), for a scene's boxes: objBox(kind, ox, oy, s) -> { hull, rect } (hull =
// its convex outline, rect = [x, y, w, h]). kinds: laptop (base + open lid), router (body + antenna tips), phone, adapter
// (board + chip), ethBox, workspace, mediaCard. Saves working iso extents out by hand.
const objBox = (kind, ox, oy, s = 1) => {
  const c = (x, y, z, w, d, h) => isoCorners(ox, oy, x * s, y * s, z * s, w * s, d * s, h * s);
  const m = make(ox, oy), P = {
    laptop: () => [...c(0, 0, 0, 300, 200, 16), ...c(0, 0, 16, 300, 10, 190)],
    router: () => [...c(0, 0, 0, 170, 100, 44), m.P(22 * s, 14 * s, 154 * s), m.P(148 * s, 14 * s, 154 * s)],
    phone: () => c(0, 0, 0, 120, 16, 210),
    adapter: () => [...c(0, 0, 0, 240, 160, 22), ...c(60, 40, 22, 100, 80, 14)],
    ethBox: () => c(0, 0, 0, 160, 90, 52),
    workspace: () => c(0, 0, 0, 150, 150, 90),
    mediaCard: () => c(0, 0, 0, 200, 16, 130),
  }[kind];
  if (!P) throw new Error(`objBox: unknown kind "${kind}" (laptop, router, phone, adapter, ethBox, workspace, mediaCard)`);
  const pts = P();
  return { hull: hullOf(pts), rect: boundsOf(pts) };
};
// cut plan factory: the v4 `_plan.cjs` machinery in one call, so a reel's plan only declares data.
// timing = script/timing.json. o = {
//   keys:   scene keys in order (default: each scene's line id),
//   lift:   { key: px } (default 0),   camEnd: { key: { s, x, y } } (default { s: 1, y: -6 }: no scale push under STAGE_K; hold-cut sources default { s: 1, y: 0 }),
//   R:      { name: [x, y, w, h] } rects in each scene's .lift that the cuts connect,
//   hands:  { h1: [from, to, rectA, rectB, t0, land] } rect = an R name or an array; cut = to's start; land snaps to the
//           nearest music beat (o.snap: false keeps it as given),
//   holds:  [[from, to], ...] hold cuts: the same frame on both sides, so from's camera must end at rest and both lifts match }
// Returns { KEYS, start, dur, beat, lift, camEnd, R, H, scr, hand, cam(key, { t0 }), side(key, rect, side), inbound, outbound,
// report (one row per hand: out / in side, f, issues, fix), table() (that report as text; build-scenes prints it and
// warns on every hand whose side or f is out of range, with a t0 / land that fits) }.
function plan(timing, o = {}) {
  const KEYS = o.keys || timing.scenes.map((s) => s.line);
  if (KEYS.length !== timing.scenes.length) throw new Error(`plan: ${KEYS.length} keys for ${timing.scenes.length} scenes`);
  const start = {}, dur = {};
  timing.scenes.forEach((s, i) => { start[KEYS[i]] = s.start; dur[KEYS[i]] = s.dur; });
  const beat = timing.beats ? beatGrid(timing.beats) : (t) => t;
  const holds = o.holds || [], R = o.R || {};
  const lift = Object.fromEntries(KEYS.map((k) => [k, (o.lift || {})[k] || 0]));
  const camEnd = Object.fromEntries(KEYS.map((k) => [k, { x: 0, y: 0, ...((o.camEnd || {})[k] || (holds.some(([f]) => f === k) ? { s: 1 } : { s: 1, y: -6 })) }]));
  for (const [f, t] of holds) {
    if (!(f in start) || !(t in start)) throw new Error(`plan: hold cut ${f} -> ${t} names an unknown scene`);
    const c = camEnd[f];
    if (c.s !== 1 || c.x || c.y) throw new Error(`plan: hold cut ${f} -> ${t}: ${f}'s camera must end at rest ({ s: 1 }), not ${js(c)}; the next scene starts from rest`);
    if (lift[f] !== lift[t]) throw new Error(`plan: hold cut ${f} -> ${t}: the lifts differ (${lift[f]} vs ${lift[t]})`);
  }
  const rect = (r) => {
    if (typeof r !== "string") return r;
    if (!R[r]) throw new Error(`plan: no rect R.${r}`);
    return R[r];
  };
  const scr = (key, r, settled = true) => toScreen(settled ? camEnd[key] : null, lift[key], rect(r));
  const hand = (from, to, A, B, t0, land) => {
    const cut = start[to];
    if (cut == null) throw new Error(`plan: handoff ${from} -> ${to}: unknown scene ${to}`);
    return { ...handoff({ A: scr(from, A), B: scr(to, B, false), t0, cut, land: o.snap === false ? land : beat(land) }), from, to, at: r3(t0 - start[from]) };
  };
  const H = Object.fromEntries(Object.entries(o.hands || {}).map(([k, a]) => [k, hand(...a)]));
  // handoff report (DESIGN.md 7 "Handoffs": each side 0.23-0.5 s, the cut at f 0.35-0.6): one row per hand, with the
  // beat snap and, when a value is out of range, a t0 / land that fits (the nearest beat whose in side fits)
  const SIDE = [0.23, 0.5], F = [0.35, 0.6], inR = (v, [a, b]) => v >= a - 1e-6 && v <= b + 1e-6;
  const report = Object.entries(H).map(([k, h]) => {
    const asked = (o.hands[k] || [])[5], issues = [];
    if (!inR(h.outDur, SIDE)) issues.push(`out side ${h.outDur}s`);
    if (!inR(h.inDur, SIDE)) issues.push(`in side ${h.inDur}s`);
    if (!inR(h.f, F)) issues.push(`f ${h.f}`);
    let fix = null;
    if (issues.length) {
      const beats = [...new Set(Array.from({ length: 12 }, (_, i) => beat(h.cut + SIDE[0] + i * 0.03)))]
        .filter((b) => inR(r3(b - h.cut), SIDE)).sort((a, b) => Math.abs(a - h.cut - 0.35) - Math.abs(b - h.cut - 0.35));
      const land = beats.length ? beats[0] : null;
      if (land != null) {
        const inD = r3(land - h.cut), outD = Math.min(SIDE[1], Math.max(SIDE[0], inD));
        fix = { t0: r3(h.cut - outD), land };
      }
    }
    return { k, from: h.from, to: h.to, t0: h.t0, cut: h.cut, land: h.land, asked, out: h.outDur, in: h.inDur, f: h.f, issues, fix };
  });
  const table = () => [`handoffs (each side ${SIDE.join("-")} s, f ${F.join("-")})`,
    ...report.map((r) => `  ${r.k.padEnd(5)} ${(r.from + " -> " + r.to).padEnd(20)} t0 ${String(r.t0).padEnd(6)} cut ${String(r.cut).padEnd(6)} land ${String(r.land).padEnd(7)}` +
      `${r.asked != null && Math.abs(r.asked - r.land) > 0.001 ? `(asked ${r.asked}) ` : ""}out ${r.out} in ${r.in} f ${r.f}` +
      (r.issues.length ? `  ⚠ ${r.issues.join(", ")}${r.fix ? `: try t0 ${r.fix.t0}, land ${r.fix.land}` : ": no beat gives an in side of 0.23-0.5 s (keep it, or plan with snap: false)"}` : "  ✓"))].join("\n");
  const inbound = (key) => Object.values(H).find((h) => h.to === key);
  const outbound = (key) => Object.values(H).find((h) => h.from === key);
  // the scene's camera move: from its landing, settling within SETTLE s, held still through its outbound handoff
  const cam = (key, c = {}) => {
    const i = inbound(key), h = outbound(key), t0 = c.t0 != null ? c.t0 : i ? i.inDur : 0;
    return { ...camEnd[key], t0, t1: Math.min(h ? h.at : dur[key], t0 + SETTLE) };
  };
  const side = (key, r, sideName) => { const q = rect(r); return { lx: q[0], ly: q[1], lift: lift[key], cam: sideName === "out" ? camEnd[key] : null }; };
  return { KEYS, start, dur, beat, lift, camEnd, R, H, scr, hand, cam, side, inbound, outbound, report, table };
}

// ---------- device objects (Limusic phone frame, AnyPS5 game controller) ----------
// phone frame (Limusic reel): a flat frontal handset for a drawn app screen. A rounded bezel body (g500, 2.5px ink),
// two volume buttons on the left and a power button on the right, an inset screen (g900, 2px ink) with a status bar
// (9:41, punch-hole camera, signal, battery) and a home indicator. `inner` is laid out in a cw x ch design space
// (default 400 x 580) and scaled to fill the screen's width. (x, y, w, h) = the body; the buttons stand 9px out on
// both sides, so its box is [x - 9, y, w + 18, h]. o = { bezel (16), radius (screen corner, 40), cw, ch,
// status (true), home (true), attr (extra attributes on the wrapper) }. The body is the morph-frame source/target
// rect of a match cut (wipeOut "#id-c", then hide "#id" on the cut).
// ids: #id (wrapper), #id-c (screen contents layer) · starts: visible; wipeOut("#id-c", at) empties the screen
function phoneFrame(id, x, y, w, h, inner = "", o = {}) {
  const bz = o.bezel == null ? 16 : o.bezel, sr = o.radius == null ? 40 : o.radius, cw = o.cw || 400, ch = o.ch || 580;
  const k = r3((w - 2 * bz - 4) / cw);
  const status = o.status === false ? "" :
    `<div style="position:absolute;left:28px;top:12px;font-size:17px;font-weight:600;font-variant-numeric:tabular-nums">9:41</div>` +
    `<svg style="position:absolute;left:0;top:0" width="${cw}" height="40">` +
    `<circle cx="${cw / 2}" cy="23" r="8" fill="${T.g700}" stroke="${T.ink}" stroke-width="1.5"/>` +
    [0, 1, 2, 3].map((i) => `<rect x="${cw - 100 + i * 7}" y="${25 - i * 3}" width="4.5" height="${5 + i * 3}" fill="${T.ink}"/>`).join("") +
    `<rect x="${cw - 64}" y="16" width="30" height="14" fill="none" stroke="${T.ink}" stroke-width="1.5"/><rect x="${cw - 61}" y="19" width="19" height="8" fill="${T.ink}"/>` +
    `<rect x="${cw - 33}" y="20" width="3" height="6" fill="${T.ink}"/></svg>`;
  const home = o.home === false ? "" : `<div style="position:absolute;left:${cw / 2 - 55}px;top:${ch - 14}px;width:110px;height:5px;background:${T.g100}"></div>`;
  const btn = (side, by, bh) => `<div style="position:absolute;${side}:-9px;top:${by}px;width:14px;height:${bh}px;background:${T.g300};border:2.5px solid ${T.ink};box-sizing:border-box"></div>`;
  const s = h / 812;
  return `<div id="${id}" ${o.attr || ""} style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px">` +
    btn("left", r1(170 * s), r1(70 * s)) + btn("left", r1(256 * s), r1(70 * s)) + btn("right", r1(220 * s), r1(110 * s)) +
    `<div style="position:absolute;inset:0;background:${T.g500};border:2.5px solid ${T.ink};border-radius:${sr + bz}px;box-sizing:border-box"></div>` +
    `<div style="position:absolute;left:${bz}px;top:${bz}px;right:${bz}px;bottom:${bz}px;background:${T.g900};border:2px solid ${T.ink};border-radius:${sr}px;overflow:hidden;box-sizing:border-box">` +
    `<div id="${id}-c" class="wc"><div style="position:absolute;left:0;top:0;width:${cw}px;height:${ch}px;transform:scale(${k});transform-origin:0 0">` +
    status + inner + home + `</div></div></div></div>`;
}

// the controller's white tones (AnyPS5: the user asked for the white DualSense look): face, band, dark edges
const PAD_WH = { face: "#D9D8D3", band: "#F2F1EC", line: T.on };
const padHull = (A, x0, y0, z0, x1, y1, z1) => hullOf([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map((q) => A.at(q).map(r1)));
const GLOW_PULSE = { head: 0.1, tail: 0.24, lap: 2.4 };
const rrPath = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
// glowing screen frame (LarpLess hook, Leonida reel; replaced the front monitor at the user's ask, 2026-11-23): the
// frame for a beat that puts a real clip or shot on "your screen". A rounded g900 frame (radius 24) round a 16:9
// screen, a lime border with a soft glow and a short pulse circling it (kept subtle: the one glow the reel allows).
// (x, y) = the frame's top-left, w = its width (948 at x 66 fills the field); the screen is inset 10 px. Put the clip
// in scr inside a div with border-radius 14 + overflow hidden. Returns { svg, scr: the screen rect [x, y, w, h], box:
// the frame [x, y, w, h], h }. Motion: glowRun(id, t0, dur) in the anim runs the pulse; on a "doesn't work" beat dim it
// (pulse strokes #id-p0/-p1/-p0g/-p1g and #id-bg to opacity 0, the border #id-b to 0.2).
// ids: #id (g), border #id-b, glow #id-bg, pulse strokes #id-p0 (tail) #id-p1 (head) + their glows #id-p0g #id-p1g · starts: visible (pulse parked until glowRun)
function glowFrame(id, x, y, w, o = {}) {
  const rad = o.radius || 24, pad = o.pad || 10, sw = w - 2 * pad, sh = Math.round((sw * 9) / 16), h = sh + 2 * pad, d = rrPath(x, y, w, h, rad);
  const fil = `<filter id="${id}-gl" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>`;
  const ring = (sid, len, sw2, op, blur) => `<path id="${sid}" d="${d}" pathLength="1" fill="none" stroke="${T.lime}" stroke-width="${sw2}" stroke-linecap="round" stroke-dasharray="${len} ${r3(1 - len)}" stroke-dashoffset="0" opacity="${op}"${blur ? ` filter="url(#${id}-gl)"` : ""}/>`;
  const svg = `<g id="${id}"><defs>${fil}</defs>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${T.g900}"/>` +
    `<path id="${id}-bg" d="${d}" fill="none" stroke="${T.lime}" stroke-width="4" opacity="0.1" filter="url(#${id}-gl)"/>` +
    `<path id="${id}-b" d="${d}" fill="none" stroke="${T.lime}" stroke-width="2" opacity="0.55"/>` +
    ring(`${id}-p0g`, GLOW_PULSE.tail, 7, 0.12, true) + ring(`${id}-p1g`, GLOW_PULSE.head, 9, 0.28, true) +
    ring(`${id}-p0`, GLOW_PULSE.tail, 2, 0.3, false) + ring(`${id}-p1`, GLOW_PULSE.head, 2.5, 0.65, false) + `</g>`;
  return { svg, scr: [x + pad, y + pad, sw, sh], box: [x, y, w, h], h };
}
// anim code: the glow frame's pulse circles it at an even pace from lap phase t0 (s) for dur s; a hold cut passes the
// first scene's length as the second scene's t0, so one pulse runs on across the cut
const glowRun = (id, t0, dur) => {
  const off = (t) => -(t / GLOW_PULSE.lap), sh = GLOW_PULSE.tail - GLOW_PULSE.head;
  return [["p1", 0], ["p1g", 0], ["p0", sh], ["p0g", sh]].map(([k, o]) =>
    `tl.fromTo("#${id}-${k}", { attr: { "stroke-dashoffset": ${r2(off(t0) + o)} } }, { attr: { "stroke-dashoffset": ${r2(off(t0 + dur) + o)} }, duration: ${r2(dur)}, ease: "none" }, 0);`).join("\n      ");
};
// game controller (GameNative / AnyPS5 reels), crafted with the Anatomy kit: a bevelled body on two grips, a d-pad,
// four face buttons, two sticks and a home lamp (one lime lamp, #id-lmp, opacity 0). marks: "ps" = the white
// DualSense look (white body and grips, black centre, white touchpad, the four PlayStation shapes), "xbox" = the dark
// body with A B X Y letters, "" = dark and unmarked. 300 (x) x 150 (y), grips to y 205, at u = 1. (ox, oy) = the
// back corner on the ground; place it by its screen footprint with padAt. Motion: assemble(q(parts), at); light the
// lamp on its word (tl.to("#id-lmp", { opacity: 1 })).
// ids: #id (g), parts #id-p0 (body + grips) #id-p1 (d-pad, buttons, marks, lamp) #id-p2 (sticks), lamp #id-lmp · starts: visible
function pad(id, ox, oy, u = 1, marks = "") {
  const A = anat(ox, oy, u), K = A.K, ZB = 34, WH = PAD_WH;
  const wht = marks === "ps", bo = wht ? { bevel: 3, top: WH.band, lit: WH.band, dark: WH.face, line: WH.line } : { bevel: 3 };
  let p0 = [12, 198].map((x) => A.slab({ x, y: 70, w: 90, d: 135, r: 44 }, 0, ZB - 4, bo)).join("");
  p0 += A.slab({ x: 0, y: 0, w: 300, d: 150, r: 52 }, 0, ZB, bo);
  p0 += A.ink(K.planOutline(K.insetPlan({ x: 0, y: 0, w: 300, d: 150, r: 52 }, 10), ZB, A.PR), 1.25, wht ? WH.line : T.ink);
  if (wht) {
    p0 += `<path d="${K.planOutline({ x: 74, y: 56, w: 152, d: 90, r: 22 }, ZB, A.PR)}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.5"/>`;
    p0 += A.slab({ x: 104, y: 4, w: 92, d: 48, r: 8 }, ZB, 3, { top: WH.band, lit: WH.band, dark: WH.face, line: WH.line, sw: 2 });
  }
  let p1 = A.slab({ x: 98, y: 98, w: 46, d: 16, r: 3 }, ZB, 6, { top: T.g300, lit: T.g500, dark: T.g700 }) +
    A.slab({ x: 113, y: 83, w: 16, d: 46, r: 3 }, ZB, 6, { top: T.g300, lit: T.g500, dark: T.g700 });
  const BT = [[236, 30], [258, 52], [214, 52], [236, 74]];   // top, right, left, bottom
  p1 += BT.map(([x, y]) => A.cyl(x, y, 10, ZB, 7, { steps: 28, top: T.g300, lit: T.g500, dark: T.g700, sw: 1.75 })).join("");
  const zt = ZB + 7;
  if (marks === "xbox") {
    p1 += BT.map(([x, y], i) => `<g transform="${A.topM(x, y, zt)}"><text x="0" y="4" text-anchor="middle" font-family="Inter" font-weight="600" font-size="11" fill="${T.ink}">${["Y", "B", "X", "A"][i]}</text></g>`).join("");
  } else if (marks === "ps") {
    const sh = [
      `<path d="M0 -5 L4.6 3 H-4.6 Z" fill="none" stroke="${T.ink}" stroke-width="1.5" ${nsv}/>`,
      `<circle r="4.6" fill="none" stroke="${T.ink}" stroke-width="1.5" ${nsv}/>`,
      `<rect x="-4" y="-4" width="8" height="8" fill="none" stroke="${T.ink}" stroke-width="1.5" ${nsv}/>`,
      `<path d="M-4 -4 L4 4 M4 -4 L-4 4" stroke="${T.ink}" stroke-width="1.5" stroke-linecap="round" ${nsv}/>`,
    ];
    p1 += BT.map(([x, y], i) => `<g transform="${A.topM(x, y, zt)}">${sh[i]}</g>`).join("");
  }
  if (!wht) p1 += [[132, 42], [168, 42]].map(([x, y]) => A.slab({ x: x - 9, y: y - 4, w: 18, d: 8, r: 4 }, ZB, 4, { top: T.g500, lit: T.g500, dark: T.g700, sw: 1.5 })).join("");
  const lx = 150, ly = wht ? 64 : 22, lr = wht ? 6 : 8;
  p1 += `<path d="${K.ring(lx, ly, lr, ZB, A.PR, 28)}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.5"/>` +
    `<path id="${id}-lmp" d="${K.ring(lx, ly, lr, ZB, A.PR, 28)}" fill="${T.lime}" stroke="${T.on}" stroke-width="1.5" opacity="0"/>`;
  const stick = (x, y) => `<path d="${K.ring(x, y, 24, ZB, A.PR, 36)}" fill="${T.g900}" stroke="${T.ink}" stroke-width="1.5"/>` +
    A.cyl(x, y, 9, ZB, 12, { steps: 24, top: T.g500, lit: T.g500, dark: T.g700, sw: 1.5 }) +
    A.cyl(x, y, 19, ZB + 10, 8, { steps: 36, top: T.g100, bevel: 2 }) + A.ink(K.ring(x, y, 12, ZB + 18, A.PR, 28), 1.25);
  const p2 = stick(62, 46) + stick(196, 112);
  const svg = `<g id="${id}">${[p0, p1, p2].map((s, i) => `<g id="${id}-p${i}">${s}</g>`).join("")}</g>`;
  const hull = padHull(A, 0, 0, 0, 300, 205, ZB + 18);
  return { svg, parts: [`#${id}-p0`, `#${id}-p1`, `#${id}-p2`], top: A.at([150, 22, ZB]).map(r1), hull, box: boundsOf(hull) };
}
// a game controller placed by its screen footprint: cx = the screen x of its plan's centre, base = the screen y of its
// front-bottom corner. Returns pad()'s { svg, parts, top, hull, box } plus ox, oy.
// ids: as pad() · starts: visible
function padAt(id, cx, base, u = 1, marks = "") {
  const W = 300 * u, D = 205 * u, ox = r1(cx - ((W - D) * C) / 2), oy = r1(base - (W + D) / 2);
  return { ...pad(id, ox, oy, u, marks), ox, oy };
}


// ---- Free Game Claimer reel (2026-12-10, the user's rules): drop dust, frame swap, frame drop ----
// drop dust (DESIGN.md 7 "Drop dust"): the ground burst for a dropped object or frame: 14 off-white puffs and 6 ink
// streaks along its contact edge that kick outward and up and fade on twos. A drop that gets dust never bounces
// (dropDust lands it with e 0). cx = the object's centre x, y = its contact (bottom) y, w = its footprint width.
// ids: #id-p0..13 (puffs), #id-s0..5 (streaks) · starts: hidden; dustAt(id, at) fires it
function dust(id, cx, y, w) {
  const N = 14;
  const puffs = Array.from({ length: N }, (_, i) => {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) / (N / 2 - 1);
    const x = cx + side * (w * 0.15 + k * w * 0.4), r = 9 + ((i * 7) % 4) * 3;
    return `<circle id="${id}-p${i}" cx="${r2(x)}" cy="${r2(y - 6 - (i % 3) * 4)}" r="${r}" fill="${T.ink}" opacity="0"/>`;
  }).join("");
  const streaks = [[-1, 0], [-1, 1], [-1, 2], [1, 0], [1, 1], [1, 2]].map(([sx, k], i) => {
    const x0 = cx + sx * (w * 0.5 + 8), y0 = y - 6 - k * 14;
    return `<line id="${id}-s${i}" x1="${r2(x0)}" y1="${r2(y0)}" x2="${r2(x0 + sx * 30)}" y2="${r2(y0 - 4 - k * 8)}" stroke="${T.ink}" stroke-width="4" stroke-linecap="round" opacity="0"/>`;
  }).join("");
  return `<svg width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible;z-index:8" data-layout-allow-overlap>${puffs}${streaks}</svg>`;
}
// anim code: fires dust(id) at contact time at: puffs spread 70-130 px out and up to 40 px, scale 0.6 -> 1.8, fading
// over 10 f on twos (steps); streaks fly 40 px out over 8 f
function dustAt(id, at) {
  let c = "";
  for (let i = 0; i < 14; i++) {
    const dir = i % 2 ? 1 : -1, d = 70 + ((i * 5) % 7) * 10;
    c += `tl.fromTo("#${id}-p${i}", { x: 0, y: 0, scale: 0.6, opacity: 1 }, { x: ${dir * d}, y: ${-12 - ((i * 3) % 5) * 7}, scale: 1.8, opacity: 0, duration: 0.34, ease: "steps(5)", transformOrigin: "50% 50%", immediateRender: false }, ${r2(at)}); `;
  }
  for (let i = 0; i < 6; i++) c += `tl.fromTo("#${id}-s${i}", { opacity: 1, x: 0 }, { opacity: 0, x: ${i < 3 ? -40 : 40}, duration: 0.27, ease: "steps(4)", immediateRender: false }, ${r2(at)}); `;
  return c;
}
// anim code: a drop with dust (DESIGN.md 7 "Drop dust"): land() timed by its CONTACT frame tc (not its start), with no
// rebound (e 0), then the dust burst and an optional camera kick on the contact frame. sel starts hidden at its drop
// position (land sets it at build). o = { mass ("medium"), dy (240), dx (0), sq (by mass: light 0.03, medium 0.03,
// heavy 0.015), origin ("50% 100%"), p (the scene prefix, for kick), kick (px: 0 = none; medium 2, heavy 4-5) }
function dropDust(sel, dustId, tc, o = {}) {
  const dy = o.dy == null ? 240 : o.dy, mass = o.mass || "medium", tf = Math.sqrt((2 * dy) / 6000);
  const sq = o.sq == null ? (mass === "heavy" ? 0.015 : 0.03) : o.sq;
  const opts = JSON.stringify({ mass, dy, dx: o.dx || 0, e: 0, sq, origin: o.origin || "50% 100%" });
  return `land("${sel}", ${r2(tc - tf)}, ${opts}); ${dustAt(dustId, tc)}` + (o.kick && o.p ? ` kick("${o.p}", ${r2(tc)}, ${o.kick});` : "");
}
// anim code: frame swap (DESIGN.md 7 "Frame swap"): change screenshots by moving the FRAMES, never by sliding the
// picture inside one frame. outSel (the current screenshot frame) slides out left tilting -7 deg (12 f, E.in) while
// inSel (the next frame, built at the same rect) comes in from the right tilted +7 deg, straightens (9 f), then
// drops 40 px and lands flat with no bounce, a dust burst along its base (dust(dustId, its centre x, its bottom y,
// its width)) and a 3 px kick. at = the word that changes the picture. o = { p (scene prefix, for kick), tilt (7),
// dx (1150) }
function frameSwap(outSel, inSel, dustId, at, o = {}) {
  const tilt = o.tilt || 7, dx = o.dx || 1150, tc = at + 0.3 + 0.115;
  return `
      gsap.set("${inSel}", { x: ${dx}, y: -40, rotation: ${tilt}, transformOrigin: "50% 100%" });
      tl.to("${outSel}", { x: ${-dx}, rotation: ${-tilt}, duration: 0.36, ease: E.in, transformOrigin: "50% 100%" }, ${r2(at - 0.08)});
      tl.to("${inSel}", { x: 0, rotation: 0, duration: 0.3, ease: "power2.out" }, ${r2(at)});
      tl.to("${inSel}", { y: 0, duration: 0.115, ease: "power1.in" }, ${r2(at + 0.3)});
      ${dustAt(dustId, tc)}` + (o.p ? ` kick("${o.p}", ${r2(tc)}, 3);` : "");
}
// anim code: a screenshot container frame drops into place (DESIGN.md 7 "Frame drop"): it falls dy px (300) from
// above under gravity and lands flat with no bounce, a 1.2% squash, a dust burst along its base and a 4 px kick on
// the contact frame tc. Build dust(dustId, its centre x, its bottom y, its width x 1.05) after it in the DOM.
function frameDrop(sel, dustId, tc, o = {}) {
  return dropDust(sel, dustId, tc, { mass: "heavy", dy: o.dy || 300, sq: 0.012, p: o.p, kick: o.kick == null ? 4 : o.kick });
}

module.exports = {
  fs, path, T, C, S, make, tube, arrow, leader, check,
  r1, txt, label, lead, dtube, barrow, cube, bez, bpath, samples, nsv,
  router, wifiArcs, phone, mergeGlyph, fanGlyph, GLYPHS, laptop, adapter, appWin, tagInner, plate, stag,
  ethBox, stopwatch, gauge, workspace, ICONS, icoTile, POINTER, ph, js,
  mediaCard, layer, slider, sliderAnim, hlBox,
  BZ_SRC, EZ, bz, E, r2, r3, CAM_O, camOf, toScreen, placeAt, lerp, lerpR, handoff, segEase, carry, morphCode,
  SETTLE, MB, mframe, appWinC, trimRect, hlTrim, pulse, klabel, typed, beatGrid,
  anat, selector, board, rack, rackAt,
  CSS, HELPERS, HELPERS_RUN, scene, sceneRaw, limeEdges, keyOf, makeCues, ctaScene, ctaRects, ctaCut, todoScene,
  screenWin, fitShot, shotBox, agentWin, rails, dimLine, stretch, lensIn, lensOut, converge, pushScreens, zoomIn,
  flatPath, pathPts, spark, sparkRun, ping, sdraw, seed, implode, seedIn, odo, roll, chrome,
  STAGE_K, fullBleed, flashLayer, kword, hold, wordCount, kspan, swapPlate, regionOf, boundsOf, hullOf, isoHull, isoBounds, objBox, plan,
  phoneFrame, glowFrame, glowRun, pad, padAt,
  dust, dustAt, dropDust, frameSwap, frameDrop,
};
