// Light replica UI (DESIGN.md 5.9; from the freehire and Prism reels): every custom app window a reel draws is a close,
// simplified replica of the product's own interface in its LIGHT theme: white cards with a hairline, near-black
// headings, grey meta text, the product's own accent on its one primary button and its progress, and a cursor that
// clicks (and drags) what the line names. Built on ui.cjs's box/tx, so type follows the interface guideline (sizes
// x1.5). Use: const F = require("../lib/light.cjs")(L, { acc: "#5a5cf0" }), C = F.C;  (pass the product's colours, read
// off its site or screenshots; everything else has a neutral default). PAL is the reel's data palette (DESIGN.md 2).
module.exports = (L, over = {}) => {
  // ui.cjs itself (FEAT, MONO, card, input, ...), for anything this kit doesn't have
  const U = require("./ui.cjs")(L);
  const tx = U.tx;
  // an absolutely placed div (x, y, w, h in the parent's px): ui.cjs box
  const box = U.box;
  // the light tokens: neutral defaults, the product's own colours passed in `over` (acc = its primary / accent)
  const C = {
    bg: "#ffffff", soft: "#f5f6f9", line: "#e8e9ef", edge: "#d8dae3", track: "#e9ebf1", ink: "#15171d", body: "#3d414b", muted: "#686d7b",
    acc: "#5a5cf0", accT: "#4547d8", accBg: "#eceefe", green: "#1e9a55", greenBg: "#e3f5ea", orange: "#c27a12", orangeBg: "#fdf1dc",
    ...over,
  };
  // the data palette (DESIGN.md 2 "Data palette"): colourful lanes, threads, segments, chart series and progress in
  // visual components, in this order (Prism reel). Lime stays the reel's brand accent (captions, tags, CTA).
  const PAL = ["#8b7cf6", "#5b8def", "#22c3e6", "#2ec4a6", "#f2b632", "#f0609e", "#a37cf0", "#3ccf91"];
  const px = (n) => `${Math.round(n * 100) / 100}px`;
  // the hairline edge as an inset shadow (no layout cost, no outer shadow)
  const hair = (c = C.edge) => `box-shadow:inset 0 0 0 1.5px ${c};`;
  // one line of UI text in the body colour (ui.cjs tx with the light defaults)
  const t = (id, x, y, text, o = {}) => tx(id, x, y, text, { c: C.body, ...o });

  // a small line icon in a 22 box (d = a path from I, or your own)
  const ico = (x, y, d, s = 22, c = C.muted, sw = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 22 22" style="position:absolute;left:${px(x)};top:${px(y)}"><path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // line icons for ico()
  const I = {
    close: "M6 6 L16 16 M16 6 L6 16", chev: "M6 9 L11 14 L16 9", check: "M5 11.5 L9 15.5 L17 7",
    search: "M9.5 4 a5.5 5.5 0 1 0 0.01 0 M13.6 13.6 L18 18", dl: "M11 3 V14 M6 9.5 L11 14.5 L16 9.5 M4 18.5 H18",
    video: "M3 5 H19 V17 H3 Z M9 8.5 L14 11 L9 13.5 Z", file: "M6 3 H13 L17 7 V19 H6 Z M13 3 V7 H17",
    pause: "M8 5 V17 M14 5 V17", play: "M7 4.5 L17 11 L7 17.5 Z", mail: "M3 6 H19 V17 H3 Z M3 6 L11 12 L19 6",
    ext: "M9 5 H5 V17 H17 V13 M12 4 H18 V10 M18 4 L10 12", sliders: "M4 6 H18 M4 11 H18 M4 16 H18 M8 4 V8 M14 9 V13 M7 14 V18",
  };
  // a light app window: white card, 14px radius, hairline, a 56px title row with an icon (o.icon: a path, or o.logo:
  // a CSS background url for the product's icon) and the title on the left and a close cross on the right; title null = none.
  // ids: #id, #id-c (contents: wipeIn / wipeOut leave the bare white card for the morph frame) · starts: visible
  const win = (id, x, y, w, h, title, inner, o = {}) =>
    `<div id="${id}" ${o.attr || ""} style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:14px;overflow:hidden;background:${C.bg};${hair()}${o.style || ""}">` +
    `<div id="${id}-c" class="wc">` +
    (title == null ? "" : `<div class="tbar" style="position:absolute;left:0;top:0;right:0;height:56px;border-bottom:1.5px solid ${C.line}">` +
      (o.logo ? box("", 20, 13, 30, 30, `background:url(${o.logo}) center/contain no-repeat;border-radius:7px;`) : ico(22, 17, o.icon || I.file, 22, C.acc)) +
      `<span style="position:absolute;left:62px;top:14px;font-size:22px;font-weight:510;color:${C.ink};${U.FEAT}white-space:pre">${title}</span>` +
      ico(w - 44, 17, I.close, 22, C.muted) + `</div>`) +
    inner + `</div></div>`;
  // the light morph frame for match cuts between these windows (the lib's five transform-only parts in white +
  // hairline; pass bg / edge to match a dark page or screenshot on the other side of the cut)
  // ids: #id, parts #id-f/-t/-b/-l/-r · starts: zero size; morphCode / mfSet / morph place and move it
  const mframe = (id, bg = C.bg, edge = C.edge) => `<div id="${id}" class="mf" data-layout-allow-overlap>` +
    [["f", "mf-f", `background:${bg}`], ["t", "mf-h", `background:transparent;border-top:1.5px solid ${edge}`],
      ["b", "mf-h", `background:transparent;border-bottom:1.5px solid ${edge}`], ["l", "mf-v", `background:transparent;border-left:1.5px solid ${edge}`],
      ["r", "mf-v", `background:transparent;border-right:1.5px solid ${edge}`]]
      .map(([k, c, st]) => `<i id="${id}-${k}" class="${c}" style="${st}" ${L.MB()} data-layout-allow-overlap></i>`).join("") + `</div>`;

  // a progress bar: rounded track and a fill resting at frac (scaleX, set by sxInit: never a CSS transform)
  // ids: #id (track), #id-f (fill: tween scaleX) · starts: at frac once sxInit(p) runs first in the anim
  const bar = (id, x, y, w, h, frac, col = C.acc) => box(id, x, y, w, h, `border-radius:${h / 2}px;background:${C.track};overflow:hidden;`,
    box(`${id}-f`, 0, 0, w, h, `border-radius:${h / 2}px;background:${col};transform-origin:0 50%;--sx:${frac};`));
  // anim code, put it first in the anim: every element of the scene built with a --sx custom property starts at
  // that scaleX (set by GSAP, so a later scaleX tween never trips gsap_css_transform_conflict)
  const sxInit = (p) => `document.querySelectorAll('[id^="${p}-"]').forEach((e) => { const v = e.style.getPropertyValue("--sx"); if (v !== "") gsap.set(e, { scaleX: +v }); });`;
  // a badge's width for its text
  const badgeW = (s, fs = 19) => Math.round(s.length * fs * 0.55 + 28);
  // a badge chip: kind green ("Resumable", "Connected"), acc ("HDR", "New"), orange ("Paused"), neutral; o.check = a leading check
  const badge = (id, x, y, s, kind = "neutral", o = {}) => {
    const fs = o.fs || 19, w = o.w || badgeW(s, fs) + (o.check ? 24 : 0), h = o.h || 34;
    const bg = { green: C.greenBg, acc: C.accBg, orange: C.orangeBg, neutral: C.soft }[kind];
    const fg = { green: C.green, acc: C.accT, orange: C.orange, neutral: C.muted }[kind];
    return box(id, x, y, w, h, `border-radius:7px;background:${bg};`,
      (o.check ? ico(10, (h - 18) / 2, I.check, 18, fg, 2.4) : "") +
      t("", o.check ? 32 : 0, (h - fs * 1.25) / 2, s, { fs, fw: 510, c: fg, w: o.check ? w - 40 : w, align: o.check ? "left" : "center" }));
  };
  // a chip's width for its text
  const chipW = (s, fs = 19) => Math.round(s.length * fs * 0.54 + 26);
  // an outlined chip (tags, skills, filters); o = { id, w, h, fs, c, edge, bg }
  const chip = (x, y, s, o = {}) => box(o.id || "", x, y, o.w || chipW(s, o.fs), o.h || 36, `border-radius:8px;${hair(o.edge || C.edge)}${o.bg ? `background:${o.bg};` : ""}`,
    t("", 0, ((o.h || 36) - (o.fs || 19) * 1.25) / 2, s, { fs: o.fs || 19, c: o.c || C.body, w: o.w || chipW(s, o.fs), align: "center" }));
  // the tag colours (from /explainer-reel's token chips): pass a name or a hex to tag()
  const TAGC = { grey: "#9ca3af", blue: "#60a5fa", green: "#34d399", amber: "#fbbf24", rose: "#f472b6", violet: "#a78bfa",
    cyan: "#22d3ee", coral: "#d97757", indigo: "#615ced", orange: "#ff6a00", red: "#ff5f57" };
  // a tag's width for its text (mono, 21px)
  const tagW = (s, fs = 21) => Math.round(s.length * fs * 0.6 + 30);
  // a colour-coded tag (Prism reel, the /explainer-reel token chip): a 2px outline in its colour, the same colour
  // tinted as the fill (o.tint %, 13 default; 30 = the selected one, e.g. "8K HDR" among 1080p / 4K), ink text in
  // the mono face at 590. One colour per item (youtube red, vimeo cyan, twitch violet, soundcloud orange), grey for
  // plain values. Use it for sites, sources, formats, qualities, file types and model names in a drawn UI.
  // ids: #id · starts: visible (pop it in on its word)
  const tag = (id, x, y, s, col = "grey", o = {}) => {
    const c = TAGC[col] || col, fs = o.fs || 21, h = o.h || 40, w = o.w || tagW(s, fs);
    return box(id, x, y, w, h, `border-radius:9px;box-shadow:inset 0 0 0 2px ${c};background:color-mix(in srgb, ${c} ${o.tint || 13}%, #ffffff);`,
      t("", 0, (h - fs * 1.25) / 2, s, { fs, fw: 590, c: C.ink, mono: true, w, align: "center" }));
  };
  // a row of tags, 10px apart: items = [[text, colour, { id, tint }], ...]; ids default to `${id}-0..n`.
  // Returns { html, w, ids } (ids for pop(), in order: pop them one by one as the line names them, or 0.12-0.3 s apart)
  const tagRow = (id, x, y, items, o = {}) => {
    let cx = 0; const ids = [];
    const html = items.map(([s, col, io = {}], i) => {
      const tid = io.id || `${id}-${i}`; ids.push(`#${tid}`);
      const w = tagW(s, o.fs), h = tag(tid, cx, 0, s, col, { ...o, ...io, w }); cx += w + (o.gap || 10); return h;
    }).join("");
    return { html: box(id, x, y, cx - (o.gap || 10), o.h || 40, "", html), w: cx - (o.gap || 10), ids };
  };
  // an icon tile in front of a row (a file, an app): rounded soft square with a line icon
  const tile = (x, y, d = I.file, s = 52) => box("", x, y, s, s, `border-radius:12px;background:${C.soft};${hair(C.line)}`, ico((s - 26) / 2, (s - 26) / 2, d, 26, C.muted, 1.8));
  // buttons: "primary" (the product's accent, white text, the one primary action per view) or "ghost" (hairline); icon = a path from I
  const btn = (id, x, y, w, h, text, kind = "primary", fs = 22, icon) => box(id, x, y, w, h,
    kind === "primary" ? `background:${C.acc};border-radius:10px;` : `border-radius:10px;${hair()}background:${C.bg};`,
    (icon ? ico((w - text.length * fs * 0.56) / 2 - 30, (h - 22) / 2, icon, 22, kind === "primary" ? "#fff" : C.ink, 2.2) : "") +
    t("", icon ? 14 : 0, (h - fs * 1.25) / 2, text, { fs, fw: 590, c: kind === "primary" ? "#ffffff" : C.ink, w: icon ? w - 14 : w, align: "center" }));
  // a switch drawn off and on as two layers, so a click flips it with tl.set
  // ids: #id, #id-off, #id-on (opacity 0) · starts: off
  const toggle = (id, x, y) => box(id, x, y, 60, 34, "",
    box(`${id}-off`, 0, 0, 60, 34, `border-radius:17px;background:${C.edge};`, `<i style="position:absolute;left:3px;top:3px;width:28px;height:28px;border-radius:50%;background:#fff"></i>`) +
    box(`${id}-on`, 0, 0, 60, 34, `border-radius:17px;background:${C.acc};opacity:0;`, `<i style="position:absolute;right:3px;top:3px;width:28px;height:28px;border-radius:50%;background:#fff"></i>`));
  // a green status check (done); ids: #id · starts: visible (pop it in)
  const okDot = (id, x, y, s = 26) => `<svg id="${id}" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" style="position:absolute;left:${px(x)};top:${px(y)}">` +
    `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2 - 1}" fill="${C.green}"/><path d="M${s / 2 - 5.5} ${s / 2 + 0.5} L${s / 2 - 1.5} ${s / 2 + 4.5} L${s / 2 + 6} ${s / 2 - 4}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // a text that swaps between values on a click or a word (each its own span, swapped with tl.set)
  // ids: #id, #id-v0..n · starts: shows vals[0]
  const swapTxt = (id, x, y, vals, o = {}) => box(id, x, y, o.w || 240, (o.fs || 24) * 1.4, "",
    vals.map((v, i) => t(`${id}-v${i}`, 0, 0, v, { ...o, w: o.w || 240, style: `${o.style || ""}${i ? "opacity:0;" : ""}` })).join(""));

  // ---- the cursor (DESIGN.md 5.9: every click or drag in a drawn UI is done by it) ----
  // the pointer (the kit's POINTER) and a ripple ring in the accent that opens where it clicks; place both in .lift
  // ids: #id (cursor svg, moved with x / y from left/top 0), #id-rp (ripple ring) · starts: hidden; clicks() drives them
  const cursorSvg = (id) =>
    `<svg id="${id}" class="cursor" width="46" height="62" viewBox="0 0 46 62" data-layout-allow-overlap style="left:0;top:0;opacity:0;z-index:5">${L.POINTER}</svg>` +
    `<div id="${id}-rp" data-layout-allow-overlap style="position:absolute;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:3px solid ${C.acc};opacity:0;z-index:4"></div>`;
  // anim code: the cursor fades in near the first point, glides from `from` and clicks each point [x, y, at] (the tip
  // lands just before at, presses at at, the ripple opens). A point [x, y, at, "drag", x2, dur] presses at (x, y),
  // drags to x2 over dur (move the dragged handle with the same ease, E.inOut, from at + 0.08) and releases, no ripple.
  // out = the time it fades out (optional). Leave 0.2 s between one drag's release and the next point's press.
  const clicks = (id, from, pts, out) => {
    const r2 = L.r2;
    let code = `
      gsap.set("#${id}", { x: ${from[0]}, y: ${from[1]}, transformOrigin: "3px 3px" }); gsap.set("#${id}-rp", { scale: 0.3 });
      tl.to("#${id}", { opacity: 1, duration: 0.18, ease: E.out }, ${r2(pts[0][2] - 0.55)});`;
    let prevAt = pts[0][2] - 0.55;
    pts.forEach(([x, y, at, kind, x2, dd]) => {
      const st = r2(Math.max(prevAt + 0.12, at - 0.5)), d = r2(Math.max(0.2, at - 0.06 - st));
      code += `
      tl.to("#${id}", { x: ${x}, y: ${y}, duration: ${d}, ease: E.inOut }, ${st});
      tl.to("#${id}", { scale: 0.86, duration: 0.07, ease: E.out }, ${r2(at)});`;
      if (kind === "drag") {
        code += `
      tl.to("#${id}", { x: ${x2}, duration: ${r2(dd)}, ease: E.inOut }, ${r2(at + 0.08)});
      tl.to("#${id}", { scale: 1, duration: 0.1, ease: E.out }, ${r2(at + 0.08 + dd)});`;
        prevAt = at + 0.08 + dd;
      } else {
        code += `
      tl.to("#${id}", { scale: 1, duration: 0.1, ease: E.out }, ${r2(at + 0.08)});
      tl.set("#${id}-rp", { x: ${x + 3}, y: ${y + 3} }, ${r2(at)});
      tl.fromTo("#${id}-rp", { scale: 0.3, opacity: 0.9 }, { scale: 1.25, opacity: 0, duration: 0.42, ease: E.out, immediateRender: false }, ${r2(at)});`;
        prevAt = at;
      }
    });
    if (out != null) code += `
      tl.to("#${id}", { opacity: 0, duration: 0.2, ease: E.in }, ${r2(out)});`;
    return code;
  };
  // anim code: the clicked element dips and comes back (the click's feedback on the button itself)
  const press = (sel, at) => `
      tl.to("${sel}", { scale: 0.96, duration: 0.07, ease: E.out }, ${L.r2(at)});
      tl.to("${sel}", { scale: 1, duration: 0.12, ease: E.out }, ${L.r2(at + 0.08)});`;

  return { U, C, PAL, box, t, hair, ico, I, win, mframe, bar, sxInit, badge, badgeW, chip, chipW, TAGC, tagW, tag, tagRow, tile, btn, toggle, okDot, swapTxt, cursorSvg, clicks, press };
};
