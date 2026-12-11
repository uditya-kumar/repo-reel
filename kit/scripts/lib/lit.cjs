// Lit objects (DESIGN.md 5.10 "Lit tier"; reel-direction references/lighting-materials.md): the pieces a reel needs
// when its direction brief says "Render tier: lit". Hero objects are lit by ONE key light from the upper-left, are
// made of a named material that answers that light its own way, have thickness and bevels, meet their ground with
// the right contact (shadow, reflection, pool), and one of them at a time is the lit subject. Everything here is
// plain HTML/CSS inside a scene's html (or over), animated with fromTo / to tweens only, so it is seek-safe.
// Use: const M = require("../lib/lit.cjs")(L);  then M.slab(...), M.sheen(...), M.ground(...).
// The reel's locked identity does not change: page, grid, Inter, lime accent, captions, frame chrome and CTA stay as
// DESIGN.md has them; supporting parts (leaders, labels, tags, plates, tubes) stay line work. A lit object carries no
// ink outline: its rim pair (a light line on its top and left bevel, a dark line on its bottom and right) replaces it.
// Nothing here is content: build each reel's own objects from these, never the reference reels' props.
module.exports = (L, over = {}) => {
  const T = L.T;
  const r2 = (n) => Math.round(n * 100) / 100;
  const px = (n) => `${r2(n)}px`;
  // sizes of built pieces by id, so the anim builders (sheen, growCyl, growBar, turn) need no numbers repeated
  const REG = {};
  // ink for labels and leaders that sit on a LIGHT ground (page / studio): the kit's off-white ink is unreadable there
  const INK = "#15171d";
  // layout-lint attributes for decoration layers (shadows, sheens, grounds, halos): they overlap things on purpose
  const DECO = `data-layout-ignore data-layout-allow-overlap`;
  // a brushed-metal grain to lay over a face gradient (dir: the brush direction in degrees; 90 = horizontal strokes)
  const brush = (dir = 90, a = 0.07) => `repeating-linear-gradient(${dir}deg, rgba(255,255,255,${a}) 0 1px, rgba(0,0,0,${r2(a * 0.8)}) 1px 3px)`;

  // the material table (DESIGN.md 5.10): how each material answers the upper-left key. face = the lit face's fill,
  // hi / lo = its rim pair (top-left light line, bottom-right dark line), side = its thickness face, glossy = whether
  // a sheen may cross it. Pick a material for what the object MEANS in the script; add a reel's own material by
  // passing { mats: { name: { face, hi, lo, side, glossy } } } to the module.
  const MAT = {
    gold: { face: `linear-gradient(135deg, #fff2ae 0%, #f3d04f 20%, #d3a224 52%, #96700f 100%)`, hi: "rgba(255,250,214,.95)", lo: "rgba(74,52,6,.9)", side: "linear-gradient(180deg, #8a6612, #5c430b)", glossy: true },
    goldBrushed: { face: `${brush(90, 0.09)}, linear-gradient(135deg, #ffefa0 0%, #eec744 22%, #c89a1f 56%, #8c680f 100%)`, hi: "rgba(255,250,214,.9)", lo: "rgba(74,52,6,.9)", side: "linear-gradient(180deg, #86630f, #57400a)", glossy: true },
    steel: { face: `${brush(90, 0.06)}, linear-gradient(135deg, #f6f7f9 0%, #c3c6cd 26%, #868a94 62%, #50535b 100%)`, hi: "rgba(255,255,255,.95)", lo: "rgba(22,23,27,.9)", side: "linear-gradient(180deg, #5d6068, #36383e)", glossy: true },
    aluminium: { face: `linear-gradient(180deg, #eceef1 0%, #cfd2d8 42%, #a4a8b1 100%)`, hi: "rgba(255,255,255,.95)", lo: "rgba(70,73,82,.85)", side: "linear-gradient(180deg, #8e929b, #686b74)", glossy: false },
    gunmetal: { face: `linear-gradient(180deg, #5c5f67 0%, #3c3e44 36%, #25262a 100%)`, hi: "rgba(160,164,174,.9)", lo: "rgba(6,6,8,.95)", side: "linear-gradient(180deg, #1f2023, #121315)", glossy: false },
    plastic: { face: `linear-gradient(180deg, #34363b 0%, #26272b 100%)`, hi: "rgba(98,101,110,.8)", lo: "rgba(4,4,5,.9)", side: "linear-gradient(180deg, #1b1c1f, #101113)", glossy: false },
    glass: { face: `linear-gradient(160deg, #1a1c21 0%, #0c0d10 55%, #050506 100%)`, hi: "rgba(84,88,98,.75)", lo: "rgba(0,0,0,1)", side: "#050506", glossy: true },
    white: { face: `linear-gradient(180deg, #ffffff 0%, #f1f2f4 100%)`, hi: "rgba(255,255,255,1)", lo: "rgba(170,174,184,.9)", side: "linear-gradient(180deg, #cfd2d8, #b4b8c0)", glossy: false },
    paper: { face: `linear-gradient(180deg, #f6f3ea 0%, #ece8dc 100%)`, hi: "rgba(255,255,255,.9)", lo: "rgba(150,142,120,.7)", side: "#cfc9b8", glossy: false },
    pcb: { face: `linear-gradient(160deg, #1f6a45 0%, #17523a 55%, #0f3a2a 100%)`, hi: "rgba(96,190,140,.6)", lo: "rgba(4,22,14,.9)", side: "linear-gradient(180deg, #0f3a2a, #082117)", glossy: false },
    ...(over.mats || {}),
  };
  // an enamel / painted material in any colour (a coin face, a coloured block, a bar): flat colour, lighter toward the
  // key, with a soft rim pair. col = the identity colour of the thing it stands for (DESIGN.md 5.10 "Identity colours")
  const enamel = (col) => ({ face: `linear-gradient(135deg, color-mix(in srgb, ${col} 78%, #fff) 0%, ${col} 45%, color-mix(in srgb, ${col} 72%, #000) 100%)`, hi: `color-mix(in srgb, ${col} 45%, #fff)`, lo: `color-mix(in srgb, ${col} 45%, #000)`, side: `color-mix(in srgb, ${col} 55%, #000)`, glossy: true });
  const mat = (m) => (typeof m === "string" ? MAT[m] || MAT.gunmetal : m);
  // the CSS for one lit face of a material: its fill plus the rim pair as inset lines b px wide (default 2)
  const face = (m, b = 2) => { const k = mat(m); return `background:${k.face};box-shadow:inset ${b}px ${b}px 0 ${k.hi},inset -${b}px -${b}px 0 ${k.lo};`; };

  // contact with the ground (DESIGN.md 5.10 "Contact"), for a w x h object whose box starts at 0,0 of its wrapper:
  // "page" = one soft drop shadow down-right (white diagram page) · "studio" = a tight contact shadow under it plus a
  // wider, fainter one down-right (white studio) · "dark" = a soft pool of the object's own colour on a dark floor
  // (o.pool = the colour; no shadow on a dark page) · "none". The shadow is always offset AWAY from the key.
  // ids: #id-s (the shadow / pool layer; tween its opacity and scale as the object lifts or lands)
  const contact = (id, w, h, kind, o = {}) => {
    const r = o.r == null ? 10 : o.r;
    if (kind === "page") return `<div id="${id}-s" ${DECO} style="position:absolute;left:${px(w * 0.035 + 8)};top:${px(h * 0.05 + 14)};width:${px(w)};height:${px(h)};border-radius:${px(r)};background:rgba(15,17,22,.26);filter:blur(${px(Math.max(16, Math.min(w, h) * 0.07))})"></div>`;
    if (kind === "studio") return `<div id="${id}-s" ${DECO} style="position:absolute;left:0;top:0;width:${px(w)};height:${px(h)}">` +
      `<div style="position:absolute;left:${px(w * 0.1)};top:${px(h - 6)};width:${px(w * 1.02)};height:${px(Math.max(26, h * 0.12))};border-radius:50%;background:radial-gradient(ellipse at 50% 50%, rgba(15,17,22,.22), rgba(15,17,22,0) 70%)"></div>` +
      `<div style="position:absolute;left:${px(w * 0.02)};top:${px(h - 9)};width:${px(w * 0.96)};height:18px;border-radius:50%;background:radial-gradient(ellipse at 50% 50%, rgba(15,17,22,.5), rgba(15,17,22,0) 72%)"></div></div>`;
    if (kind === "dark") return `<div id="${id}-s" ${DECO} style="position:absolute;left:${px(-w * 0.15)};top:${px(h - Math.max(20, h * 0.1))};width:${px(w * 1.3)};height:${px(Math.max(48, h * 0.26))};border-radius:50%;background:radial-gradient(ellipse at 50% 50%, color-mix(in srgb, ${o.pool || "#ffffff"} 26%, transparent), transparent 70%)"></div>`;
    return "";
  };

  // a lit slab: a frontal bevelled plate, block, lid or device body made of one material, with thickness, a rim pair,
  // its contact with the ground and (on a glossy face) a sheen band ready to cross it. `inner` = its parts in the
  // slab's own px (screws, vents, a window, an lcd, another slab). o = { r (corner radius 10), bevel (rim width 2),
  // depth (thickness px shown under the face: 0), ground ("page" | "studio" | "dark" | "none": "none"), pool (colour
  // for a dark ground's pool), sheen (true on glossy materials), attr, style }.
  // ids: #id (wrapper: move / land this), #id-f (face), #id-sh (sheen band), #id-s (contact) · starts: visible, sheen parked
  const slab = (id, x, y, w, h, m, inner = "", o = {}) => {
    const k = mat(m), r = o.r == null ? 10 : o.r, d = o.depth || 0;
    const sh = (o.sheen == null ? k.glossy : o.sheen);
    REG[id] = { w, h };
    return `<div id="${id}" ${o.attr || ""} style="position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};${o.style || ""}">` +
      contact(id, w, h + d, o.ground || "none", { r, pool: o.pool }) +
      (d ? `<div style="position:absolute;left:0;top:${px(d)};width:${px(w)};height:${px(h)};border-radius:${px(r)};background:${k.side}"></div>` : "") +
      `<div id="${id}-f" style="position:absolute;left:0;top:0;width:${px(w)};height:${px(h)};border-radius:${px(r)};overflow:hidden;${face(k, o.bevel == null ? 2 : o.bevel)}">` + inner +
      (sh ? band(id, w, h) : "") + `</div></div>`;
  };
  // the sheen band itself (slab, phone and coin add it; add it by hand inside any overflow:hidden glossy face of w x h)
  // ids: #id-sh · starts: hidden (opacity 0); sheen(id, at) sends it across once
  const band = (id, w, h) => `<i id="${id}-sh" ${DECO} style="position:absolute;left:0;top:${px(-h * 0.25)};width:${px(Math.max(26, w * 0.18))};height:${px(h * 1.5)};background:linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.5) 50%, rgba(255,255,255,0) 100%);opacity:0;pointer-events:none"></i>`;
  // anim code: the sheen (DESIGN.md 7 "Sheen"): one band of light crosses a glossy face left to right in 8 f, once.
  // Fire it 2-6 f after the object settles or on the word that names it; one object at a time; a rationed accent
  // (`sheen` rows in the direction's hit list). o = { dur (0.27), w (the face width when the id was not built here) }
  const sheen = (id, at, o = {}) => {
    const w = o.w || (REG[id] && REG[id].w) || 300, bw = Math.max(26, w * 0.18), dur = o.dur || 0.27;
    return `tl.set("#${id}-sh", { opacity: 1 }, ${r2(at)}); tl.fromTo("#${id}-sh", { x: ${r2(-bw * 1.8)}, skewX: -22 }, { x: ${r2(w + bw * 0.8)}, skewX: -22, duration: ${dur}, ease: "power1.inOut", immediateRender: false }, ${r2(at)}); tl.set("#${id}-sh", { opacity: 0 }, ${r2(at + dur)}); `;
  };

  // ---- parts a real object has (inside a slab's inner, in the slab's px) ----
  // a screw head: a small steel disc with a slot, lit from the upper-left
  const screw = (x, y, r = 7) => `<div style="position:absolute;left:${px(x - r)};top:${px(y - r)};width:${px(2 * r)};height:${px(2 * r)};border-radius:50%;background:radial-gradient(circle at 35% 30%, #c9ccd3, #6b6e77 60%, #3b3d43);box-shadow:inset -1px -1px 0 rgba(0,0,0,.6), 0 1px 0 rgba(255,255,255,.12)"><i style="position:absolute;left:18%;top:46%;width:64%;height:8%;background:rgba(10,10,12,.75);transform:rotate(-28deg)"></i></div>`;
  // the four corner screws of a w x h plate, inset by m px
  const screws4 = (w, h, m = 18, r = 7) => [[m, m], [w - m, m], [m, h - m], [w - m, h - m]].map(([a, b]) => screw(a, b, r)).join("");
  // a vent grille: n dark slots in a w x h area, each with a lit lower lip
  const vents = (x, y, w, h, n = 8) => { const g = h / n; return Array.from({ length: n }, (_, i) => `<i style="position:absolute;left:${px(x)};top:${px(y + i * g)};width:${px(w)};height:${px(g * 0.55)};border-radius:${px(g * 0.3)};background:#08090a;box-shadow:0 1px 0 rgba(255,255,255,.14)"></i>`).join(""); };
  // a recess (a window, a slot, a screen well): a dark inset with an inner shadow under its top-left lip
  // ids: #id (when given) · starts: visible
  const recess = (id, x, y, w, h, inner = "", o = {}) => `<div ${id ? `id="${id}"` : ""} style="position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};border-radius:${px(o.r == null ? 6 : o.r)};overflow:hidden;background:${o.bg || "linear-gradient(160deg, #101114, #060607)"};box-shadow:inset 3px 4px 8px rgba(0,0,0,.85), inset -1px -1px 0 rgba(255,255,255,.16)">${inner}</div>`;
  // small caps marked on an object (a part name, IN / OUT, a serial): light print with a dark upper edge on a dark
  // material (the default), dark print with a light lower edge on a light one (o.on = "light"). Both pass the
  // contrast check at 15 px; never use a mid-grey "engraved" tone, it fails it.
  const engrave = (x, y, text, o = {}) => `<span style="position:absolute;left:${px(x)};top:${px(y)};font-size:${px(o.size || 15)};font-weight:600;letter-spacing:.14em;text-transform:uppercase;white-space:pre;color:${o.c || (o.on === "light" ? "#15171d" : "#ecebe6")};text-shadow:${o.on === "light" ? "0 1px 0 rgba(255,255,255,.35)" : "0 -1px 0 rgba(0,0,0,.55)"}">${text}</span>`;
  // a lit display (digits, a status word): an emissive readout in its own colour inside a recess. It is a practical
  // light: the one saturated thing on the object. ids: #id (the text) · starts: visible (tween its text with count / swap)
  const lcd = (id, x, y, w, h, text, col = T.lime, o = {}) => recess("", x, y, w, h,
    `<span id="${id}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:${o.align || "center"};padding:0 ${px(o.pad == null ? 12 : o.pad)};box-sizing:border-box;font-size:${px(o.size || h * 0.56)};font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:.04em;white-space:pre;color:${col};text-shadow:0 0 10px color-mix(in srgb, ${col} 55%, transparent)">${text}</span>`, { r: o.r == null ? 5 : o.r });
  // a status lamp: a dark well with a coloured cap that lights (lampOn) with a small glow
  // ids: #id (the lit cap) · starts: off (opacity 0) unless o.on
  const lamp = (id, x, y, r = 7, col = T.lime, o = {}) => `<div style="position:absolute;left:${px(x - r)};top:${px(y - r)};width:${px(2 * r)};height:${px(2 * r)};border-radius:50%;background:#08090a;box-shadow:inset 1px 1px 2px rgba(0,0,0,.9), 0 1px 0 rgba(255,255,255,.14)"><i id="${id}" style="position:absolute;inset:1.5px;border-radius:50%;background:radial-gradient(circle at 35% 30%, #fff, ${col} 55%);box-shadow:0 0 ${px(r * 1.6)} color-mix(in srgb, ${col} 70%, transparent);opacity:${o.on ? 1 : 0}"></i></div>`;
  // anim code: a lamp (or any practical light built hidden) comes on over 4 f
  const lampOn = (id, at) => `tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.13, ease: E.out, immediateRender: false }, ${r2(at)}); `;
  // anim code: a lamp goes out over 6 f (the old subject's light leaves as the new one arrives)
  const lampOff = (id, at) => `tl.to("#${id}", { opacity: 0, duration: 0.2, ease: E.in }, ${r2(at)}); `;

  // ---- coin / disc: an object with a visible edge that can turn to face the camera ----
  // a coin, token or badge seen from the front: a metal rim, a coloured enamel face with an embossed mark, and a
  // thickness crescent under it. o = { col (face colour: its identity colour), rim ("gold" | "steel" | a material),
  // mark (html or an svg string centred in the face; dark `on` ink on a light or mid face, white only on a face dark
  // enough for 3:1), t (thickness px: r * 0.16), ground, pool }. turn(id, at) stands
  // it on its edge and turns it to face. Use it for whatever THIS reel counts (a token, a credit, a star, a file disc).
  // ids: #id (wrapper), #id-d (disc), #id-e (edge), #id-sh (sheen), #id-s (contact) · starts: visible, facing
  const coin = (id, cx, cy, r, o = {}) => {
    const rim = mat(o.rim || "gold"), en = enamel(o.col || "#f2b632"), t = o.t == null ? r * 0.16 : o.t, rw = Math.max(4, r * 0.12);
    REG[id] = { w: 2 * r, h: 2 * r, t };
    return `<div id="${id}" ${o.attr || ""} style="position:absolute;left:${px(cx - r)};top:${px(cy - r)};width:${px(2 * r)};height:${px(2 * r)}">` +
      contact(id, 2 * r, 2 * r + t * 0.5, o.ground || "none", { r, pool: o.pool || o.col }) +
      `<div id="${id}-e" style="position:absolute;left:0;top:${px(t * 0.5)};width:100%;height:100%;border-radius:50%;background:repeating-linear-gradient(90deg, rgba(0,0,0,.28) 0 2px, rgba(255,255,255,.1) 2px 4px), ${rim.side}"></div>` +
      `<div id="${id}-d" style="position:absolute;left:0;top:0;width:100%;height:100%;border-radius:50%;overflow:hidden;${face(rim, 2)}">` +
      `<div style="position:absolute;left:${px(rw)};top:${px(rw)};right:${px(rw)};bottom:${px(rw)};border-radius:50%;background:${en.face};box-shadow:inset 2px 3px 5px rgba(0,0,0,.4), inset -1px -1px 0 rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center">${o.mark || ""}</div>` +
      band(id, 2 * r, 2 * r) + `</div></div>`;
  };
  // anim code: the turn (DESIGN.md 7 "Turn"): a coin stands on its edge and turns to face the camera over dur
  // (0.4 s = 12 f): the disc opens as the cosine of the angle while its edge slides in from the side as the sine, so the
  // thickness is seen on the way round. One turn per hero object, on the word that needs it. o = { dur, dir (1 = edge
  // shows on the right, -1 left), back (true: face -> edge-on instead, for an exit) }
  const turn = (id, at, o = {}) => {
    const dur = o.dur || 0.4, t = ((REG[id] && REG[id].t) || 14) * 1.6 * (o.dir || 1);
    return o.back
      ? `tl.to("#${id}-d", { scaleX: 0.06, duration: ${dur}, ease: "sine.in", transformOrigin: "50% 50%" }, ${r2(at)}); tl.to("#${id}-e", { scaleX: 0.06, x: ${r2(t)}, duration: ${dur}, ease: "sine.in", transformOrigin: "50% 50%" }, ${r2(at)}); `
      : `tl.fromTo("#${id}-d", { scaleX: 0.06 }, { scaleX: 1, duration: ${dur}, ease: "sine.out", transformOrigin: "50% 50%", immediateRender: false }, ${r2(at)}); tl.fromTo("#${id}-e", { scaleX: 0.06, x: ${r2(t)} }, { scaleX: 1, x: 0, duration: ${dur}, ease: "sine.out", transformOrigin: "50% 50%", immediateRender: false }, ${r2(at)}); `;
  };

  // ---- charts as objects (DESIGN.md 5.10 "Charts are objects") ----
  // a cylinder bar standing on the floor at (x, y + h): cylindrical shading (a highlight strip 30% from the left,
  // falling off to both sides), an elliptical cap one step lighter, a contact ellipse at its base. col = the identity
  // colour of what it counts, or a material name. `inner` = segment marks or the counted objects, in the body's px
  // (the body clips them). o = { ry (cap half-height: w * 0.14), frac (resting height 0..1: 1), ground, label }
  // ids: #id (wrapper), #id-b (tube: growCyl slides it), #id-c (cap), #id-s (contact) · starts: at o.frac
  const cyl = (id, x, y, w, h, col, inner = "", o = {}) => {
    const k = MAT[col] ? MAT[col] : null, c = k ? null : col, ry = o.ry == null ? w * 0.14 : o.ry, f = o.frac == null ? 1 : o.frac;
    const body = k ? `linear-gradient(90deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 22%, rgba(255,255,255,.45) 30%, rgba(255,255,255,0) 44%, rgba(0,0,0,.5) 100%), ${k.face}`
      : `linear-gradient(90deg, color-mix(in srgb, ${c} 50%, #000) 0%, ${c} 20%, color-mix(in srgb, ${c} 55%, #fff) 30%, ${c} 46%, color-mix(in srgb, ${c} 48%, #000) 100%)`;
    const cap = k ? `linear-gradient(135deg, rgba(255,255,255,.55), rgba(255,255,255,0) 60%), ${k.face}` : `linear-gradient(135deg, color-mix(in srgb, ${c} 45%, #fff), color-mix(in srgb, ${c} 85%, #fff))`;
    REG[id] = { w, h, ry };
    const travel = h - 2 * ry, y0 = r2((1 - f) * travel);
    // the tube slides inside a clip that ends at the base ellipse's centre, so growing is a transform (y), never a
    // layout tween; the base ellipse stays on the floor and the cap rides the tube's top
    return `<div id="${id}" ${o.attr || ""} style="position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}">` +
      (o.ground === "none" ? "" : `<div id="${id}-s" ${DECO} style="position:absolute;left:${px(-w * 0.12)};bottom:${px(-ry * 0.9)};width:${px(w * 1.34)};height:${px(ry * 2.4)};border-radius:50%;background:radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.55), rgba(0,0,0,0) 70%)"></div>`) +
      `<div style="position:absolute;left:0;bottom:0;width:100%;height:${px(2 * ry)};border-radius:50%;background:${body}"></div>` +
      `<div style="position:absolute;left:0;top:${px(ry)};width:100%;height:${px(travel)};overflow:hidden">` +
      `<div id="${id}-b" style="position:absolute;left:0;top:0;width:100%;height:100%;background:${body};transform:translateY(${px(y0)})">${inner}</div></div>` +
      `<div id="${id}-c" style="position:absolute;left:0;top:0;width:100%;height:${px(2 * ry)};border-radius:50%;background:${cap};box-shadow:inset 0 -1px 0 rgba(0,0,0,.25), inset 1px 1px 0 rgba(255,255,255,.5);transform:translateY(${px(y0)})"></div></div>`;
  };
  // anim code: a cylinder bar grows from f0 to f1 of its full height over dur (count its number on twos beside it)
  const growCyl = (id, at, f0, f1, dur = 0.6) => {
    const R = REG[id] || { h: 400, ry: 20 }, yy = (f) => r2((1 - f) * (R.h - 2 * R.ry));
    return `tl.fromTo("#${id}-b, #${id}-c", { y: ${yy(f0)} }, { y: ${yy(f1)}, duration: ${dur}, ease: E.out, immediateRender: false }, ${r2(at)}); `;
  };
  // a flat glossy bar (a horizontal comparison bar): a rounded track with a fill in the subject's identity colour, a
  // lighter band along the fill's top third, and the rim pair. The fill rests at scaleX 0 until growBar.
  // ids: #id (track), #id-f (fill: scaleX from the left) · starts: empty
  const bar = (id, x, y, w, h, col, o = {}) => {
    REG[id] = { w, h };
    return `<div id="${id}" ${o.attr || ""} style="position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};border-radius:${px(o.r == null ? h * 0.22 : o.r)};overflow:hidden;background:${o.track || "rgba(255,255,255,.06)"};box-shadow:inset 1px 1px 0 rgba(0,0,0,.5)">` +
      `<div id="${id}-f" style="position:absolute;left:0;top:0;width:100%;height:100%;border-radius:inherit;transform-origin:0 50%;background:linear-gradient(180deg, color-mix(in srgb, ${col} 62%, #fff) 0%, ${col} 38%, color-mix(in srgb, ${col} 78%, #000) 100%);box-shadow:inset 1.5px 1.5px 0 color-mix(in srgb, ${col} 40%, #fff), inset -1.5px -1.5px 0 color-mix(in srgb, ${col} 50%, #000)"></div></div>`;
  };
  // anim code: a flat bar's fill grows to frac of its track over dur
  const growBar = (id, at, frac, dur = 0.6) => `tl.fromTo("#${id}-f", { scaleX: 0 }, { scaleX: ${r2(frac)}, duration: ${dur}, ease: E.out }, ${r2(at)}); `;

  // extruded type as an object (a hero number or one word made of the reel's hero material): a bevelled face whose
  // extrusion runs down-right, away from the key (stacked drop-shadows, so it is one text node with a real colour for
  // the contrast check). Use once, for the result ([big word]). o = { size (150), mat ("gold"), col (the face's solid
  // colour: "#f3d04f"), sideCol (the extrusion: "#5c430b"), depth (size * 0.06) }
  // ids: #id · starts: visible
  const word3d = (id, x, y, text, o = {}) => {
    const k = mat(o.mat || "gold"), size = o.size || 150, d = Math.min(10, o.depth || Math.round(size * 0.06)), side = o.sideCol || "#5c430b";
    const ext = Array.from({ length: d }, () => `drop-shadow(1px 1px 0 ${side})`).join(" ");
    return `<span id="${id}" ${o.attr || ""} style="position:absolute;left:${px(x)};top:${px(y)};font-size:${px(size)};font-weight:800;letter-spacing:-.02em;line-height:1;white-space:pre;color:${o.col || "#f3d04f"};background:${k.face};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:${ext}">${text}</span>`;
  };

  // ---- the phone as a lit device (DESIGN.md 5.10 "The phone") ----
  // a handset seen from the front: black glass body with a rim pair, rounded corners, the island, a real status bar
  // and home bar, a LIGHT screen for the product's own UI (build `inner` with light.cjs in a cw x ch design space,
  // default 390 x 844; it is scaled to the screen), its contact with the ground and a sheen band over the screen.
  // (x, y, w) place the body; its height follows cw : ch. It is a mass object (light, glass): land it, never fade it in.
  // o = { cw, ch, ground ("page"), bg (screen colour "#ffffff"), status (true), attr }
  // ids: #id (wrapper), #id-c (screen contents), #id-sh (sheen), #id-s (contact) · starts: visible
  const phone = (id, x, y, w, inner = "", o = {}) => {
    const cw = o.cw || 390, ch = o.ch || 844, bz = w * 0.034, sw = w - 2 * bz, k = sw / cw, sh = ch * k, h = sh + 2 * bz, R = w * 0.15;
    REG[id] = { w: sw, h: sh, bw: w, bh: h };
    const ink = "#0b0c0f";
    const status = o.status === false ? "" :
      `<div style="position:absolute;left:34px;top:18px;font-size:17px;font-weight:600;color:${ink};font-variant-numeric:tabular-nums">9:41</div>` +
      `<div style="position:absolute;left:${(cw - 118) / 2}px;top:12px;width:118px;height:34px;border-radius:17px;background:#050506"></div>` +
      `<svg style="position:absolute;left:0;top:0" width="${cw}" height="52">` + [0, 1, 2, 3].map((i) => `<rect x="${cw - 96 + i * 6}" y="${32 - i * 3}" width="4" height="${4 + i * 3}" rx="1" fill="${ink}"/>`).join("") +
      `<rect x="${cw - 62}" y="22" width="27" height="13" rx="4" fill="none" stroke="${ink}" stroke-opacity=".45" stroke-width="1.2"/><rect x="${cw - 60}" y="24" width="20" height="9" rx="2.5" fill="${ink}"/></svg>`;
    return `<div id="${id}" ${o.attr || ""} style="position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}">` +
      contact(id, w, h, o.ground || "page", { r: R, pool: o.pool }) +
      `<div style="position:absolute;inset:0;border-radius:${px(R)};background:linear-gradient(145deg, #3a3c42 0%, #131417 30%, #050506 100%);box-shadow:inset 1.5px 1.5px 0 rgba(170,174,186,.75), inset -1.5px -1.5px 0 rgba(0,0,0,1)"></div>` +
      `<div style="position:absolute;left:${px(bz)};top:${px(bz)};width:${px(sw)};height:${px(sh)};border-radius:${px(R - bz)};overflow:hidden;background:${o.bg || "#ffffff"}">` +
      `<div id="${id}-c" style="position:absolute;left:0;top:0;width:${cw}px;height:${ch}px;transform:scale(${r2(k * 1000) / 1000});transform-origin:0 0">${inner}${status}` +
      `<div style="position:absolute;left:${(cw - 134) / 2}px;top:${ch - 16}px;width:134px;height:5px;border-radius:3px;background:${ink}"></div></div>` +
      band(id, sw, sh) + `</div></div>`;
  };
  // a touch mark on a phone screen (in the screen's cw x ch design px, inside phone()'s inner): the grey circle a tap
  // leaves. ids: #id · starts: hidden; touchAt fires it
  const touch = (id, x, y, r = 30) => `<i id="${id}" ${DECO} style="position:absolute;left:${px(x - r)};top:${px(y - r)};width:${px(2 * r)};height:${px(2 * r)};border-radius:50%;background:rgba(20,22,28,.28);opacity:0;pointer-events:none"></i>`;
  // anim code: a tap: the touch circle presses in (2 f), holds 3 f and lets go while it spreads (6 f). The control
  // under it changes state on the press frame `at` (micro-interactions: the target answers on the press)
  const touchAt = (id, at) => `tl.fromTo("#${id}", { scale: 1.25, opacity: 0 }, { scale: 0.9, opacity: 1, duration: 0.07, ease: E.out, transformOrigin: "50% 50%", immediateRender: false }, ${r2(at - 0.07)}); tl.to("#${id}", { scale: 1.5, opacity: 0, duration: 0.2, ease: E.out, transformOrigin: "50% 50%" }, ${r2(at + 0.1)}); `;

  // ---- grounds: frame-level lighting (DESIGN.md 5.10 "Ground plan") ----
  // a full-frame ground layer for a scene (put it FIRST in the scene's html; pass the scene's lift). Kinds:
  //   "dark"   the default page with a soft lift behind the subject at (cx, cy), so the frame has a centre
  //   "haze"   the hook ground: a haze in the hero's colour (o.col) behind it and a glossy floor line at o.floor
  //   "page"   the light diagram world: off-white with the grid, for "how it normally works" scenes
  //   "studio" the light object world: a studio sweep (wall, soft horizon at o.floor, floor a touch darker)
  // Light grounds fill the WHOLE frame, under the captions too: the scene must return capLight (true, or the spans
  // in scene seconds while the light ground is up) so the captions turn to dark ink over it (build-scenes checks).
  // They cover the frame chrome's scene bars while they are up. Use M.INK for labels and leaders on them.
  // o = { lift (the scene's lift: 0), cx (540), cy (700), col, floor (the horizon / floor y in .lift coords: 980),
  // hidden, bg (a light ground's own colour, from the brief's ground plan) }
  // ids: #id · starts: visible, or hidden (opacity 0) with o.hidden for groundSwitch
  const ground = (id, kind, o = {}) => {
    const [fx, fy, fw, fh] = L.fullBleed(), lift = o.lift || 0, top = fy - lift, cx = o.cx == null ? 540 : o.cx, cy = (o.cy == null ? 700 : o.cy) - top, fl = (o.floor == null ? 980 : o.floor) - top;
    const wrap = (css, inner = "") => `<div id="${id}" data-ground="${kind}" ${DECO} style="position:absolute;left:${px(fx)};top:${px(top)};width:${px(fw)};height:${px(fh)};${css}${o.hidden ? "opacity:0;" : ""}pointer-events:none">${inner}</div>`;
    if (kind === "dark") return wrap(`background:radial-gradient(ellipse 62% 34% at ${px(cx - fx)} ${px(cy)}, rgba(255,255,255,.075), rgba(255,255,255,0) 72%);`);
    if (kind === "haze") return wrap(`background:radial-gradient(ellipse 58% 30% at ${px(cx - fx)} ${px(cy)}, color-mix(in srgb, ${o.col || T.lime} 26%, transparent), transparent 74%);`,
      `<div style="position:absolute;left:0;top:${px(fl)};width:100%;height:${px(Math.max(0, fh - fl))};background:linear-gradient(180deg, rgba(255,255,255,.07) 0, rgba(255,255,255,.02) 2px, rgba(0,0,0,.35) 3px, rgba(0,0,0,0) 420px)"></div>`);
    if (kind === "page") {
      const lines = Array.from({ length: 11 }, (_, i) => `<i style="position:absolute;left:${px(24 + 103.2 * i - fx)};top:${px(170 - top)};width:1.5px;height:1140px;background:rgba(21,23,29,.06)"></i>`).join("");
      return wrap(`background:${o.bg || "#f6f6f3"};`, lines);
    }
    return wrap(`background:linear-gradient(180deg, #e9e9e6 0, #f6f6f4 ${px(fl * 0.55)}, #fbfbfa ${px(fl)}, #e9e9e6 ${px(fl + 3)}, #f0f0ed ${px(fl + 260)}, #f6f6f3 ${px(fh)});`);
  };
  // anim code: the ground switch (DESIGN.md 7 "Ground switch"): the world changes under a subject that holds its
  // place and look. toId (built with o.hidden, above fromId in the html, below the subject) comes up through
  // mid-grey in 4 f; fire it on the first word of the sentence that changes mode, and blur the old world's props
  // out over the same frames (dim / blurOut). Never switch grounds with nothing carried across.
  const groundSwitch = (toId, at, o = {}) => `tl.fromTo("#${toId}", { opacity: 0 }, { opacity: 1, duration: ${o.dur || 0.13}, ease: "none", immediateRender: false }, ${r2(at)}); `;
  // anim code: a ground leaves (back to the dark page) over 4 f
  const groundOut = (id, at, o = {}) => `tl.to("#${id}", { opacity: 0, duration: ${o.dur || 0.13}, ease: "none" }, ${r2(at)}); `;

  // ---- one lit subject (DESIGN.md 5.10 "One lit subject") ----
  // a floor outline in a subject's identity colour, round its footprint: a rounded rect (or o.pts: polygon points for
  // an iso footprint) with a soft glow of the same colour. It is a ring on the GROUND, not a halo round the object:
  // put it under the object in the html. ids: #id (the stroke) · starts: undrawn; ringOn draws it, ringOff clears it
  const ring = (id, x, y, w, h, col, o = {}) => {
    const sw = o.sw || 3, shape = o.pts
      ? `<polygon id="${id}" points="${o.pts.map((p) => p.map(r2).join(",")).join(" ")}" pathLength="1"`
      : `<rect id="${id}" x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${o.r == null ? 14 : o.r}" pathLength="1"`;
    return `<svg ${DECO} width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none;filter:drop-shadow(0 0 10px color-mix(in srgb, ${col} 70%, transparent))">${shape} fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`;
  };
  // anim code: the floor outline draws round the subject over 10 f, on the word that names it
  const ringOn = (id, at, dur = 0.33) => `tl.fromTo("#${id}", { strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, duration: ${dur}, ease: E.inOut, immediateRender: false }, ${r2(at)}); `;
  // anim code: the old subject's outline fades over 7 f as the next subject's comes on (one glow at a time)
  const ringOff = (id, at) => `tl.to("#${id}", { opacity: 0, duration: 0.23, ease: E.in }, ${r2(at)}); `;
  // a soft halo of an identity colour BEHIND an object on a dark ground (w x h box at x, y): small and quiet
  // (blur 22 px, 30%). Dark grounds only: on a light ground the pointer is a shadow and a colour fill.
  // ids: #id · starts: hidden; lampOn(id, at) lights it, lampOff clears it
  const halo = (id, x, y, w, h, col) => `<div id="${id}" ${DECO} style="position:absolute;left:${px(x - 10)};top:${px(y - 10)};width:${px(w + 20)};height:${px(h + 20)};border-radius:28px;background:color-mix(in srgb, ${col} 30%, transparent);filter:blur(22px);opacity:0;pointer-events:none"></div>`;
  // anim code: everything that is NOT the subject sits back: to 45% and a 6 px blur over 8 f (a rack focus when the
  // new subject arrives in front). sel = the group(s) to send back. o = { to (0.45), blur (6), dur (0.27) }
  const dim = (sel, at, o = {}) => `tl.to("${sel}", { opacity: ${o.to == null ? 0.45 : o.to}, filter: BL(${o.blur == null ? 6 : o.blur}), duration: ${o.dur || 0.27}, ease: E.out }, ${r2(at)}); `;
  // anim code: a dimmed group comes back sharp and full (it is the subject again)
  const undim = (sel, at, o = {}) => `tl.to("${sel}", { opacity: 1, filter: BL(0), duration: ${o.dur || 0.27}, ease: E.out }, ${r2(at)}); `;

  // a mirrored reflection of a static object on a glossy dark floor (DESIGN.md 5.10 "Contact"): a flipped copy of its
  // html under its base (x, y, w, h = the object's box), 30% strong, gone within `fade` px (default 0.9 x h). The copy
  // has its ids stripped, so it does not follow tweens on the original's children: use it for an object that holds
  // (the hook hero, the poster frame). Wrap it and the object in one group to move them together.
  const mirror = (html, x, y, w, h, o = {}) => {
    const gap = o.gap == null ? 6 : o.gap, fade = o.fade || h * 0.9, H = y + h;
    const m = `linear-gradient(0deg, #000 0, transparent ${px(fade)})`;
    return `<div ${DECO} style="position:absolute;left:0;top:${px(2 * H + gap)};width:1080px;height:${px(H)};transform:scaleY(-1);transform-origin:0 0;opacity:${o.a == null ? 0.3 : o.a};-webkit-mask-image:${m};mask-image:${m};pointer-events:none">${html.replace(/\sid="[^"]*"/g, "")}</div>`;
  };

  return {
    MAT, INK, enamel, face, brush, contact, slab, band, sheen,
    screw, screws4, vents, recess, engrave, lcd, lamp, lampOn, lampOff,
    coin, turn, cyl, growCyl, bar, growBar, word3d,
    phone, touch, touchAt,
    ground, groundSwitch, groundOut, ring, ringOn, ringOff, halo, dim, undim, mirror,
  };
};
