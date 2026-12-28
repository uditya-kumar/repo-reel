// Showpieces: big lit objects from finished reels, one plain drawing each (no ids to animate, no motion). sheet.jpg shows
// them; README.md says what each was for. They are here for how they are built (light, bevels, layers, real parts):
// a new reel draws its own object for its own idea, and borrows a technique, not the picture.
// In make-storyboard.cjs, copy the function you need (node $S/api.mjs --show <name> --src prints it) or load them all:
//   const X = require("<this folder>/showpieces.cjs")(B);
// svg ids inside a piece (gradients, filters) are fixed names: draw a piece once per scene, or move its <defs> to DEFS.
module.exports = (B) => {
const { box, svg, shade, blend, metal, T } = B;

// ---- a small perspective camera for svg: cam3(...) returns project(x, y, z) -> [px, py]; y is up, the base is y = 0
const cam3 = (cx, cy, yaw, pitch = 13, S = 1) => (x, y, z) => {
  const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a), Y = y * Math.cos(b) - Z * Math.sin(b), D = y * Math.sin(b) + Z * Math.cos(b), k = 1900 / (1900 - D) * S;
  return [(cx + X * k).toFixed(1), (cy - Y * k).toFixed(1)];
};
// a filled 3D polygon through a camera
const poly = (c, pts, a) => `<path d="M${pts.map((p) => c(...p).join(" ")).join("L")}Z" ${a}/>`;
// a solid box standing on y (w and d are half sizes), its front edged in a colour
const cuboid = (c, w, h, d, y, col, edge) => poly(c, [[w, y, d], [w, y, -d], [w, y + h, -d], [w, y + h, d]], `fill="${shade(col, .55)}"`) + poly(c, [[-w, y, d], [-w, y, -d], [-w, y + h, -d], [-w, y + h, d]], `fill="${shade(col, .55)}"`) + poly(c, [[-w, y + h, d], [w, y + h, d], [w, y + h, -d], [-w, y + h, -d]], `fill="${shade(col, 1.6)}"`) + poly(c, [[-w, y, d], [w, y, d], [w, y + h, d], [-w, y + h, d]], `fill="${col}" stroke="${edge}" stroke-width="3"`);
// a pixel sprite as voxels: V = { w, h, px: [[x, y, "#hex"], ...] }, u px a voxel, standing on y0
const voxels = (c, V, u, y0, yaw) => {
  const has = new Set(V.px.map(([x, y]) => x + "," + y)), d = u * 3, sg = yaw > 0 ? 0 : 1; let o = "";
  const q = (pts, f) => poly(c, pts, `fill="${f}" stroke="${f}" stroke-width="1"`);
  for (const [px, py, col] of V.px) {
    const x = (px - V.w / 2) * u, y = y0 + (V.h - 1 - py) * u, sx = x + sg * u;
    if (!has.has((px + (sg ? 1 : -1)) + "," + py)) o += q([[sx, y, d], [sx, y, -d], [sx, y + u, -d], [sx, y + u, d]], shade(col, .55));
    if (!has.has(px + "," + (py - 1))) o += q([[x, y + u, d], [x + u, y + u, d], [x + u, y + u, -d], [x, y + u, -d]], shade(col, 1.35));
  }
  for (const [px, py, col] of V.px) { const x = (px - V.w / 2) * u, y = y0 + (V.h - 1 - py) * u; o += q([[x, y, d], [x + u, y, d], [x + u, y + u, d], [x, y + u, d]], col); }
  return o;
};
// the sprite from rows of letters and a palette: sprite(["..aa..", ...], { a: "#hex" })
const sprite = (rows, pal) => ({ w: rows[0].length, h: rows.length, px: rows.flatMap((r, y) => [...r].map((c, x) => pal[c] && [x, y, pal[c]]).filter(Boolean)) });
// a glass cube with neon edges that draw up: p 0..1 (1 = sealed), base = its floor line, inner = (camera, yaw) => svg.
// The scene redraws it for each yaw / p (see README.md "One clock"), so it can turn for real
const cube = (cx, base, yaw, p, col, inner = () => "", S = 1) => {
  const hi = shade(col, 1.7), c = cam3(cx, base, yaw, 13, S), R = 270, H = 560, h = H * p, on = p >= 1;
  const V = (x, z, y) => [x * R, y, z * R], ring = [[-1, 1], [1, 1], [1, -1], [-1, -1]], ln = (a, b, w, stroke) => { const [x1, y1] = c(...a), [x2, y2] = c(...b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`; };
  const face = (i, f) => { const [a, b] = [ring[i], ring[(i + 1) % 4]]; return poly(c, [V(...a, 0), V(...b, 0), V(...b, h), V(...a, h)], `fill="${f}"`); };
  const edges = (w, s) => ring.map((a, i) => { const b = ring[(i + 1) % 4]; return ln(V(...a, 0), V(...b, 0), w, s) + (p ? ln(V(...a, 0), V(...a, h), w, s) : "") + (on ? ln(V(...a, H), V(...b, H), w, s) : ""); }).join("");
  const [fx, fy] = c(0, 0, 0);
  return svg(`<defs><radialGradient id="fl"><stop offset="0" stop-color="${col}" stop-opacity=".6"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}" stop-opacity=".26"/><stop offset=".45" stop-color="${col}" stop-opacity=".07"/><stop offset="1" stop-color="${col}" stop-opacity=".2"/></linearGradient><filter id="nb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter></defs>
<ellipse cx="${fx}" cy="${fy}" rx="${(on ? 520 : 360) * S}" ry="${(on ? 150 : 100) * S}" fill="url(#fl)"/>` + (on ? face(2, "url(#gl)") + face(3, "url(#gl)") : "") +
    inner(c, yaw) +
    (on ? face(0, "url(#gl)") + face(1, "url(#gl)") : "") + (p ? `<g filter="url(#nb)" opacity=".95">${edges(16, col)}</g>${edges(5, hi)}` : ""));
};

// ---- a chip on its board, centre (cx, cy), w px wide: p = 0 off, 1 traces lit, > 1 pulses run in. lines = its print
const chip = (cx, cy, w, p, lines, col) => {
  const u = w / 520; let t = "", pins = "", pul = "";
  for (let s4 = 0; s4 < 4; s4++) for (let i = 0; i < 12; i++) {
    const o = (i - 5.5) * 38, k = i - 5.5, bend = 70 + (5.5 - Math.abs(k)) * 26, side = Math.sign(k) * (46 + Math.abs(k) * 34), far = 1300;
    t += `<path transform="rotate(${s4 * 90})" d="M${o} -300V${-300 - bend}L${o + side} ${-300 - bend - Math.abs(side)}V${-far}"/>`;
    if (i % 4 === s4 % 3) { const yy = -300 - bend * .7; pul += `<g transform="rotate(${s4 * 90})"><ellipse cx="${o}" cy="${yy}" rx="9" ry="34" fill="#fff"/><ellipse cx="${o}" cy="${yy}" rx="26" ry="60" fill="${shade(col, 1.5)}" opacity=".55" filter="url(#bb)"/></g>`; }
    pins += `<g transform="rotate(${s4 * 90})"><rect x="${o - 11}" y="-306" width="22" height="54" rx="4" fill="url(#pin)"/><rect x="${o - 11}" y="-306" width="22" height="16" rx="4" fill="#f2f3f6"/></g>`;
  }
  const cap = [[-430, -430, 0], [440, -390, 90], [-450, 330, 90], [430, 440, 0], [-150, -640, 0], [250, 660, 0]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-50" y="-26" width="100" height="52" rx="6" fill="#2a2320"/><rect x="-50" y="-26" width="24" height="52" rx="5" fill="url(#pin)"/><rect x="26" y="-26" width="24" height="52" rx="5" fill="url(#pin)"/></g>`).join("");
  const via = [[-380, -200], [390, 180], [-330, 480], [350, -560], [-520, 60], [520, -120], [120, 540], [-240, -520]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#07060c" stroke="#4d4363" stroke-width="6"/>`).join("");
  const lit = p > 0;
  return svg(`<defs><linearGradient id="pin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9ebef"/><stop offset="1" stop-color="#777b85"/></linearGradient><linearGradient id="ep" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#35353d"/><stop offset=".5" stop-color="#1b1b21"/><stop offset="1" stop-color="#101014"/></linearGradient><filter id="bb" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="12"/></filter><filter id="grain"><feTurbulence baseFrequency=".9" numOctaves="2"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
<rect width="1080" height="1920" fill="#0b0a12"/><g transform="translate(${cx} ${cy}) scale(${u})">` + (lit ? `<g fill="none" stroke="${col}" stroke-width="18" opacity=".45" filter="url(#bb)">${t}</g>` : "") + `<g fill="none" stroke="${lit ? shade(col, 1.35) : "#3a3150"}" stroke-width="7" stroke-linejoin="round">${t}</g>` + via + cap + (p > 1 ? pul : "") + pins +
    `<rect x="-260" y="-260" width="520" height="520" rx="26" fill="url(#ep)" stroke="#4a4a55" stroke-width="4"/><rect x="-260" y="-260" width="520" height="520" rx="26" fill="#fff" filter="url(#grain)" opacity=".35"/><circle cx="-204" cy="-204" r="22" fill="#0a0a0d" stroke="#3d3d46" stroke-width="3"/>` +
    (lines ? `<g font-size="92" font-weight="600" text-anchor="middle" letter-spacing="5">${lines.map((s, i) => { const y = 46 + (i - (lines.length - 1) / 2) * 104; return `<text y="${y}" fill="#000" transform="translate(2 3)">${s}</text><text y="${y}" fill="#c9c6d2">${s}</text>`; }).join("")}</g>` : "") + `</g>`);
};

// ---- a steel padlock (190 x 224 at k = 1) with a printed word and a lamp: a fact as an object ("no root needed")
const padlock = (x, y, k, label, lamp) => svg(`<defs><linearGradient id="lk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f5f8"/><stop offset=".5" stop-color="#9da3ad"/><stop offset="1" stop-color="#d5d9e0"/></linearGradient></defs><g transform="translate(${x} ${y}) scale(${k})"><path d="M45 90V55a50 50 0 0 1 100 0v35" fill="none" stroke="#b9bec7" stroke-width="22"/><rect y="84" width="190" height="140" rx="18" fill="url(#lk)" stroke="#fff8" stroke-width="2"/><text x="95" y="140" font-size="36" font-weight="800" fill="#24272c" text-anchor="middle">${label}</text><circle cx="95" cy="176" r="12" fill="#24272c"/><path d="M91 180h8v26h-8z" fill="#24272c"/><circle cx="164" cy="108" r="9" fill="${lamp}"/></g>`);

// ---- a chrome mechanical stopwatch centred on (cx, cy), 392 px across at k = 1: secs moves the hands, press the crown
const stopwatch = (cx, cy, k, secs, press = 0, note = "") => {
  const a = ((secs / 60) % 1) * 360, CX = 540, CY = 530;
  const pt = (cx, cy, deg, r) => [+(cx + r * Math.sin((deg * Math.PI) / 180)).toFixed(1), +(cy - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)];
  const rays = (cx, cy, n, r0, r1, w) => `<path d="${Array.from({ length: n }, (_, i) => `M${pt(cx, cy, (i * 360) / n, r0).join(" ")}L${pt(cx, cy, (i * 360) / n, r1).join(" ")}`).join("")}" stroke="#17181b" stroke-width="${w}" fill="none"/>`;
  const num = (cx, cy, deg, r, t, z, w) => { const [x, y] = pt(cx, cy, deg, r); return `<text x="${x}" y="${(y + z * 0.36).toFixed(1)}" font-size="${z}" font-weight="${w}" fill="#141518" text-anchor="middle">${t}</text>`; };
  const chrome = `<linearGradient id="sw-chr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#8d939d"/><stop offset=".4" stop-color="#eef0f3"/><stop offset=".62" stop-color="#6c717b"/><stop offset=".8" stop-color="#d9dce2"/><stop offset="1" stop-color="#4e525a"/></linearGradient><linearGradient id="sw-cyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d626b"/><stop offset=".3" stop-color="#f4f5f7"/><stop offset=".55" stop-color="#a7adb6"/><stop offset=".78" stop-color="#e8eaee"/><stop offset="1" stop-color="#545962"/></linearGradient>`;
  const knurl = (x, y, w, h, n) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="url(#sw-cyl)"/><path d="${Array.from({ length: n }, (_, i) => `M${x + 5 + (i * (w - 10)) / (n - 1)} ${y + 3}v${h - 6}`).join("")}" stroke="#4b4f57" stroke-width="2.5"/>`;
  return svg(`<defs>${chrome}</defs><g transform="translate(${cx} ${cy}) scale(${k}) translate(${-CX} ${-CY})">` +
    // ring loop, stem, crown
    `<circle cx="${CX}" cy="252" r="58" fill="none" stroke="url(#sw-chr)" stroke-width="17"/><circle cx="${CX}" cy="252" r="66" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>` +
    `<g transform="translate(0 ${press * 9})"><rect x="${CX - 22}" y="296" width="44" height="52" fill="url(#sw-cyl)"/>${knurl(CX - 33, 256, 66, 46, 11)}</g>` +
    // side pusher
    `<g transform="rotate(-36 ${CX} ${CY})"><g transform="translate(0 ${press * 14})"><rect x="${CX - 12}" y="${CY - 228}" width="24" height="40" fill="url(#sw-cyl)"/>${knurl(CX - 25, CY - 258, 50, 36, 5)}</g><rect x="${CX - 18}" y="${CY - 204}" width="36" height="20" rx="4" fill="url(#sw-cyl)"/></g>` +
    // case and dial
    `<circle cx="${CX}" cy="${CY}" r="196" fill="url(#sw-chr)"/><circle cx="${CX}" cy="${CY}" r="183" fill="#7a808a"/><circle cx="${CX}" cy="${CY}" r="179" fill="url(#sw-chr)"/><circle cx="${CX}" cy="${CY}" r="169" fill="#fbfbf9"/><circle cx="${CX}" cy="${CY}" r="169" fill="none" stroke="#3f434a" stroke-width="2.5"/>` +
    rays(CX, CY, 300, 157, 164, 0.9) + rays(CX, CY, 60, 150, 164, 2) + rays(CX, CY, 12, 147, 164, 3.5) +
    Array.from({ length: 12 }, (_, i) => num(CX, CY, (i + 1) * 30, 124, String((i + 1) * 5), 30, 500)).join("") +
    // sub-dial (minutes) and the dial mark
    `<circle cx="${CX}" cy="${CY - 62}" r="52" fill="none" stroke="#17181b" stroke-width="1.2"/>${rays(CX, CY - 62, 30, 46, 52, 1.2)}` +
    Array.from({ length: 6 }, (_, i) => num(CX, CY - 62, (i + 1) * 60, 34, String((i + 1) * 10), 15, 550)).join("") +
    `<path d="M${CX} ${CY - 62}L${pt(CX, CY - 62, (secs / 1800) * 360, 40).join(" ")}" stroke="#141518" stroke-width="4" stroke-linecap="round"/><circle cx="${CX}" cy="${CY - 62}" r="8" fill="#141518"/><circle cx="${CX}" cy="${CY - 62}" r="3" fill="#c9a24a"/>` +
    (note ? `<text x="${CX + 62}" y="${CY + 8}" font-size="16" font-weight="500" fill="#141518" text-anchor="middle">${note}</text>` : "") +
    // sweep hand with its counterweight, centre boss, glass glare
    `<path d="M${pt(CX, CY, a + 180, 46).join(" ")}L${CX} ${CY}" stroke="#141518" stroke-width="10" stroke-linecap="round"/><path d="M${CX} ${CY}L${pt(CX, CY, a, 152).join(" ")}" stroke="#141518" stroke-width="5" stroke-linecap="round"/>` +
    `<circle cx="${CX}" cy="${CY}" r="14" fill="#141518"/><circle cx="${CX}" cy="${CY}" r="6" fill="#c9a24a"/><circle cx="${CX}" cy="${CY}" r="2.5" fill="#141518"/>` +
    `<path d="M${pt(CX, CY, 282, 160).join(" ")}A160 160 0 0 1 ${pt(CX, CY, 20, 160).join(" ")}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="7" stroke-linecap="round"/></g>`);
};

// ---- a folder in enamel, 460 x 340: open = the cover's angle in degrees (0 shut); inner stands in its slot, mark on the front
const folder = (x, y, k, col, mark = "", open = 0, inner = "") => {
  const back = `linear-gradient(180deg,${shade(col, 0.88)},${shade(col, 0.6)})`;
  return box(x, y, 460, 340, `transform:scale(${k});transform-origin:0 0`, box(0, 0, 175, 52, `border-radius:16px 16px 0 0;background:${back}`) +
    box(0, 34, 460, 306, `border-radius:6px 20px 20px 20px;background:${back};box-shadow:inset 2px 2px 0 rgba(255,255,255,.18),0 40px 70px rgba(0,0,0,.6)`) +
    box(26, 52, 408, 60, "border-radius:8px;background:linear-gradient(180deg,#fff,#e6e3da)") + inner +
    box(0, 92, 460, 248, `border-radius:14px 14px 20px 20px;${metal(col, { flat: true })}${open ? `transform:perspective(1200px) rotateX(${-open}deg);transform-origin:50% 100%;` : ""}`, mark));
};

// ---- a thick steel slab with a line of text on it (a file row, a list entry as a real thing), d px deep
const steelRow = (x, y, w, h, text, edge, d = 8) => box(x, y + d, w, h, `border-radius:${h * 0.18}px;background:linear-gradient(180deg,#5e636c,#2f3238)`) +
  box(x, y, w, h, `border-radius:${h * 0.18}px;overflow:hidden;${metal("steel", { flat: true })}`, box(0, 0, 7, h, `background:${edge}`) + `<div style="position:absolute;left:${h * 0.5}px;top:0;line-height:${h}px;font-size:${h * 0.42}px;font-weight:700;color:#15171d;white-space:pre;text-shadow:0 1px 0 rgba(255,255,255,.55)">${text}</div>`);

// ---- a number in polished steel with thickness, its baseline at y: size px high type, x = left edge
const steelNumber = (x, y, size, s) => svg(`<defs><linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b9bec8"/><stop offset=".56" stop-color="#8b919c"/><stop offset="1" stop-color="#dfe3e9"/></linearGradient></defs><g font-size="${size}" font-weight="800" letter-spacing="${-size * 0.04}">${[10, 8, 6, 4, 2].map((d) => `<text x="${x + d}" y="${y + d}" fill="#454a54">${s}</text>`).join("")}<text x="${x}" y="${y}" fill="url(#sn)">${s}</text></g>`);

// ---- a spun-metal coin in a colour, radius r: conic light over rings, the mark struck into it
const coin = (cx, cy, r, col, mark = "") => {
  const spun = (a) => `conic-gradient(from ${a}deg,${[0, 1, 2, 3].map((i) => `${shade(col, 0.8)} ${i * 25}%,${blend(col, "#ffffff", 0.5)} ${i * 25 + 7}%,${col} ${i * 25 + 14}%`).join(",")},${shade(col, 0.8)} 100%)`;
  const disc = (q, css) => box(cx - q, cy - q, 2 * q, 2 * q, `border-radius:50%;${css}`);
  return box(cx - r + 6, cy - r + 13, 2 * r, 2 * r, `border-radius:50%;background:${shade(col, 0.45)};box-shadow:0 30px 50px rgba(0,0,0,.55)`) + disc(r, `background:${spun(100)};box-shadow:inset 3px 3px 0 ${blend(col, "#ffffff", 0.7)},inset -3px -3px 0 ${shade(col, 0.45)}`) +
    disc(r * 0.85, `background:${shade(col, 0.72)}`) + disc(r * 0.82, `background:${spun(-30)};box-shadow:inset 2px 2px 0 ${blend(col, "#ffffff", 0.6)},inset -2px -2px 0 ${shade(col, 0.5)}`) + mark;
};

return { cam3, poly, cuboid, voxels, sprite, cube, chip, padlock, stopwatch, folder, steelRow, steelNumber, coin };
};
