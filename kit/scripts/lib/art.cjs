// Drawing pieces for the storyboard (DESIGN.md 1-5): plain html / svg strings in reel px (1080 x 1920), no ids, no
// motion. storyboard-lib.cjs hands them to make-storyboard.cjs; the scenes get the finished pieces through board.cjs.
// Each piece takes the reel's own colours, contents and sizes. Combine them, bend them, and draw what they don't have:
// they are the common ground (metal, enamel, monitor, phone, headline), not the reel's idea.
// Showpieces of earlier reels (glass cube, chip board, stopwatch, folder ...): references/pieces/ in the skill.
const T = require("./reel-lib.cjs").T;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// a hex colour made lighter (f > 1) or darker (f < 1)
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");
// a hex colour mixed with another (k = how much of b)
const blend = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

// ---------- basics ----------
// an absolutely placed box; css = any style, inner = its contents (placed from its own top left)
const box = (x, y, w, h, css = "", inner = "") => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}">${inner}</div>`;
// one line of text (Inter) in a w px wide row; css for weight, colour, align
const txt = (x, y, w, size, s, css = "") => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;font-size:${size}px;line-height:1.1;white-space:nowrap;${css}">${s}</div>`;
// a full-frame svg layer
const svg = (inner, css = "") => `<svg viewBox="0 0 1080 1920" style="position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:visible;${css}">${inner}</svg>`;
// a full-frame group (a blur, a dim or a transform over several pieces)
const group = (inner, css = "") => `<div style="position:absolute;left:0;top:0;width:1080px;height:1920px;${css}">${inner}</div>`;
// an image file under assets/, w px wide
const img = (file, x, y, w, css = "") => `<img src="../assets/${file}" alt="" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;${css}">`;
// a group that fades out before the caption band (a tall phone or window that runs off the bottom)
const fadeOut = (inner, from = 1180, to = 1305) => { const m = `linear-gradient(#000 ${from}px,transparent ${to}px)`; return group(inner, `-webkit-mask-image:${m};mask-image:${m}`); };

// ---------- grounds: css for GROUNDS[].css (DESIGN.md 4) ----------
const GROUND = {
  // near-black with a soft lift behind the subject: the default
  dark: (cy = 740) => `radial-gradient(780px 700px at 540px ${cy}px,#26272c,#101010)`,
  // a haze in the identity colour: hooks and hero beats
  haze: (col, cy = 780) => `radial-gradient(860px 760px at 540px ${cy}px,${blend(col, "#14161b", 0.55)},#14161b 75%,#101113)`,
  // the light studio with a soft horizon: "you do this" beats (set light: true so the captions turn dark)
  studio: (floor = 1115) => `linear-gradient(#f4f4f1 0,#ecece8 ${floor}px,#d9d9d4 ${floor + 115}px,#e6e6e1 1920px)`,
};

// ---------- type ----------
// the hook's on-screen headline: a small line over a big one, or two equal lines (o.even), centred at the top
const headline = (small, big, o = {}) => {
  const y = o.y || 196, c = `text-align:center;color:${o.c || "#fff"};`;
  return o.even ? txt(0, y, 1080, o.size || 80, `${small}<br>${big}`, `${c}font-weight:800;letter-spacing:-.02em`)
    : txt(0, y, 1080, o.small || 60, small, `${c}font-weight:600`) + txt(0, y + (o.gap || 72), 1080, o.size || 128, big, `${c}font-weight:700;letter-spacing:-.02em`);
};
// a caps label centred on cx
const label = (cx, y, s, o = {}) => txt(cx - 500, y, 1000, o.size || 34, s, `text-align:center;font-weight:600;letter-spacing:.04em;color:${o.c || T.ink};${o.css || ""}`);
// a tag pill centred on cx: a fact in two or three words ("NO ROOT", "FREE"). o = { bg (lime), c, size }
const tag = (cx, y, s, o = {}) => `<div style="position:absolute;left:${cx}px;top:${y}px;transform:translateX(-50%);background:${o.bg || T.lime};color:${o.c || "#111"};font-size:${o.size || 38}px;line-height:1.2;font-weight:800;padding:12px 24px;border-radius:12px;white-space:nowrap">${s}</div>`;
// a name or number with real thickness in the identity colour, centred in the row. o = { size (140), depth (8), face }
const solid = (y, s, col, o = {}) => { const d = o.depth || 8; let sh = ""; for (let i = 1; i <= d; i++) sh += `${i}px ${i}px 0 ${i <= d / 2 ? col : shade(col, 0.62)}${i < d ? "," : ""}`; return txt(o.x || 0, y, o.w || 1080, o.size || 140, s, `text-align:center;font-weight:700;letter-spacing:-.03em;color:${o.face || "#fff"};text-shadow:${sh}`); };

// ---------- materials: css for a box's style (one key light, upper left) ----------
// fine brush lines to lay over any face
const BRUSH = "url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1000' height='1000'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.006 .55' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .75 0 0 0 0 .78 0 0 0 0 .84 .55 0 0 0 -.2'/%3E%3C/filter%3E%3Crect width='1000' height='1000' filter='url(%23n)'/%3E%3C/svg%3E&quot;)";
// brushed metal: "gunmetal" (default), "steel", or a hex colour (anodised). o.flat = no drop shadow
const metal = (kind = "gunmetal", o = {}) => {
  const g = kind === "gunmetal" ? "#85888e 0%,#4a4d52 24%,#2b2d31 58%,#1c1d20 100%" : kind === "steel" ? "#f4f5f7 0%,#c3c7ce 26%,#9a9fa8 60%,#7b808a 100%"
    : `${blend(kind, "#ffffff", 0.35)} 0%,${kind} 32%,${shade(kind, 0.68)} 70%,${shade(kind, 0.45)} 100%`;
  return `background:${BRUSH},linear-gradient(135deg,${g});box-shadow:inset 3px 3px 1px rgba(232,236,244,.66),inset -3px -3px 2px rgba(0,0,0,.6)${o.flat ? "" : ",0 5px 9px rgba(0,0,0,.6)"};`;
};
// solid thickness down-right under any box: a box-shadow value to append (d px deep in col, then the soft ground shadow)
const depth = (d, col = "#141518", soft = 0.7) => `${Array.from({ length: d }, (_, i) => `${Math.round((i + 1) * 0.35)}px ${i + 1}px 0 ${col}`).join(",")},12px ${d + 36}px 70px rgba(0,0,0,${soft})`;
// a band of light across a glossy w x h face, frozen mid-way (the scene moves it once)
const sheen = (r = 0) => `<div style="position:absolute;left:0;top:0;right:0;bottom:0;border-radius:${r}px;overflow:hidden"><div style="position:absolute;left:48%;top:-20%;width:17%;height:140%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);transform:rotate(22deg)"></div></div>`;

// ---------- objects ----------
// the product's app tile in enamel with a side: s px square, inner = the mark drawn in the tile's own px. o = { sheen, css }
const tile = (x, y, s, col, inner = "", o = {}) => {
  const d = Math.max(4, Math.round(s * 0.064)), r = s * 0.2;
  let side = ""; for (let i = 1; i <= d; i += Math.max(1, d / 14)) side += `${i}px ${i}px 0 ${shade(col, 0.38)},`;
  return box(x, y, s, s, `border-radius:${r}px;background:${BRUSH},linear-gradient(135deg,${blend(col, "#ffffff", 0.35)} 0%,${col} 32%,${shade(col, 0.68)} 70%,${shade(col, 0.48)});box-shadow:inset ${s * 0.012 + 1}px ${s * 0.012 + 1}px 0 ${blend(col, "#ffffff", 0.55)},${side}${d}px ${d + s * 0.1}px ${s * 0.25}px ${col}73;${o.css || ""}`, inner + (o.sheen ? sheen(r) : ""));
};
// a white tile with a logo file on it (an OS, a format, a rival), centred on cx, with a caption under it
const logoTile = (cx, y, s, file, cap = "") => box(cx - s / 2, y, s, s, `border-radius:${s * 0.17}px;background:linear-gradient(145deg,#fff,#dcdee4);box-shadow:inset 2px 2px 0 #fff,${s * 0.06}px ${s * 0.07}px 0 #9da1aa`,
  `<img src="../assets/${file}" alt="" style="position:absolute;left:${s * 0.22}px;top:${s * 0.22}px;width:${s * 0.56}px;height:${s * 0.56}px;object-fit:contain">`) + (cap ? label(cx, y + s + 18, cap, { size: 28 }) : "");
// a desktop monitor, w px wide with a 16:9 screen; inner is drawn in screen px (screenOf gives its size).
// o = { off, led (its power lamp's colour), label (text on the chin), stand (true) }
const screenOf = (w) => [Math.round(w * 0.965), Math.round(w * 0.965 * 9 / 16)];
const monitor = (x, y, w, inner = "", o = {}) => {
  const [sw, sh] = screenOf(w), b = Math.round((w - sw) / 2), chin = Math.round(w * 0.065), h = sh + 2 * b + chin, led = o.led || "#6ee787";
  return (o.stand === false ? "" : box(x + w * 0.406, y + h, w * 0.188, w * 0.08, "background:linear-gradient(#8f949c,#5f636b)") + box(x + w * 0.29, y + h + w * 0.075, w * 0.42, w * 0.025, "border-radius:8px;background:#a8adb5;box-shadow:inset 0 2px 0 #e2e5ea")) +
    box(x, y, w, h, `border-radius:${w * 0.025}px;background:linear-gradient(140deg,#d7dae0,#9a9fa8);box-shadow:inset 2px 2px 0 #fff,0 40px 80px rgba(0,0,0,.6)`,
      box(b, b, sw, sh, "border-radius:8px;background:#050607;overflow:hidden", inner) +
      (o.label ? txt(0, sh + b * 1.6 + 2, w, w * 0.034, o.label, "text-align:center;color:#17181b;font-weight:600;letter-spacing:.06em") : "") +
      box(w - b * 2.4 - 10, sh + b + chin / 2, 14, 14, `border-radius:50%;background:${o.off ? "#555" : led};${o.off ? "" : `box-shadow:0 0 14px ${led}`}`));
};
// a phone, w px wide; inner is drawn in the screenshot's own px (o.cw x o.ch, 720 x 1600) and scaled to the screen.
// o = { silver, light (its shadow on a light ground), glow (the light round it on a dark one), hole (false: no camera), sheen }
const phone = (x, y, w, inner = "", o = {}) => {
  const b = w * 0.028, sw = w - 2 * b, cw = o.cw || 720, ch = o.ch || 1600, k = sw / cw, h = ch * k + 2 * b;
  return box(x, y, w, h, `border-radius:${w * 0.115}px;background:${o.silver ? "linear-gradient(135deg,#f4f5f7,#a9adb4 45%,#d9dbdf)" : "linear-gradient(135deg,#5b5f67,#1b1c20 30%,#2c2e33)"};box-shadow:inset 2px 2px 0 rgba(255,255,255,.4),inset -2px -2px 0 rgba(0,0,0,.5),${o.light ? "26px 34px 60px rgba(0,0,0,.27)" : `0 0 90px ${o.glow || "#8d929c"}44`};${o.css || ""}`,
    box(-w * 0.008, h * 0.2, w * 0.01, h * 0.1, `background:${o.silver ? "#999" : "#3a3c42"}`) +
    box(b, b, sw, h - 2 * b, `border-radius:${w * 0.09}px;overflow:hidden;background:#0c0c12`, box(0, 0, cw, ch, `transform:scale(${k.toFixed(4)});transform-origin:0 0`, inner) +
      (o.hole === false ? "" : box(sw / 2 - w * 0.065, w * 0.035, w * 0.13, w * 0.04, "border-radius:99px;background:#000")) + (o.sheen ? sheen(w * 0.09) : "")));
};
// a real screenshot in its 2.5 px ink outline, w px wide. size = [W, H] of the file; o.crop = [x, y, w, h] of its px;
// o.dim (0..1) darkens it. The height comes from the picture, so it is never stretched
const shot = (file, x, y, w, size, o = {}) => {
  const [cx, cy, cw, ch] = o.crop || [0, 0, ...size], k = w / cw;
  return box(x, y, w, Math.round(ch * k), `outline:2.5px solid ${T.ink};overflow:hidden;${o.css || ""}`, `<img src="../assets/${file}" alt="" style="position:absolute;left:${-cx * k}px;top:${-cy * k}px;width:${size[0] * k}px;${o.dim ? `filter:brightness(${1 - o.dim})` : ""}">`);
};
// a round-cornered selection frame in a colour, with heavy corner brackets: it picks out one part of the picture
const pickFrame = (x, y, w, h, col) => {
  const c = Math.min(44, w * 0.32, h * 0.32), o = 4, l = x - o, t = y - o, r = x + w + o, b = y + h + o;
  return svg(`<g fill="none" stroke="${col}"><rect x="${x}" y="${y}" width="${w}" height="${h}" stroke-width="4"/><path stroke-width="9" d="M${l} ${t + c}V${t}H${l + c}M${r - c} ${t}H${r}V${t + c}M${r} ${b - c}V${b}H${r - c}M${l + c} ${b}H${l}V${b - c}"/></g>`);
};
// the cursor with its tip at (x, y); a finger's touch centred on (x, y)
const cursor = (x, y) => svg(`<path transform="translate(${x} ${y}) scale(1.25)" d="M0 0V46L11 36L19 54L28 50L20 33H35Z" fill="#111" stroke="#fff" stroke-width="3.5"/>`);
const touch = (x, y, r = 46) => box(x - r, y - r, 2 * r, 2 * r, "box-sizing:border-box;border-radius:50%;background:rgba(255,255,255,.4);border:5px solid #fff;box-shadow:0 0 0 3px rgba(0,0,0,.3)");
// the white burst under something that has just landed: cx, y = its contact line, w = its width. col for a light ground
const dust = (cx, y, w, col = "#f1efe9") => { let g = ""; for (let i = 0; i < 14; i++) { const f = i / 13 - 0.5; g += `<circle cx="${(cx + f * (w + 130)).toFixed(1)}" cy="${y - ((i * 11) % 4) * 9}" r="${13 + ((i * 7) % 5) * 5}" fill="${col}" opacity="${(0.35 + ((i * 3) % 4) * 0.12).toFixed(2)}"/>`; } return svg(g); };

module.exports = { T, esc, shade, blend, box, txt, svg, group, img, fadeOut, GROUND, headline, label, tag, solid, BRUSH, metal, depth, sheen, tile, logoTile, screenOf, monitor, phone, shot, pickFrame, cursor, touch, dust };
