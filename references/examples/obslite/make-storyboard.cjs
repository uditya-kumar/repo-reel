// A finished storyboard (Obs Lite, a small screen recorder next to OBS): every frame, and the drawing code its scenes import.
// Look at how it is built, not at what it shows: sheet.jpg is the page's frames, scenes/ the motion between them.
//   - the pieces come first, one const or function per thing that moves on its own (even one line of text);
//   - each frame is only a sum of pieces, so a scene can take them apart again;
//   - parts that carry over a cut (tile, playUi + fileName, lastSign) are one piece used by both scenes;
//   - one idea runs through the reel: the red capture frame picks the part that stays, three times.
// It needs the project's own files (audio, script/, assets/shots, assets/logos), so it doesn't run from this folder.
const B = require("./storyboard-lib.cjs");
const { box, txt, svg, group, label, cursor, dust, BRUSH, cta } = B;

const S = "../assets/shots/", LG = "../assets/logos/";
const BLUE = "#2f57cf", RED = "#e5474d", INK = B.T.ink;
// one lit ground, with a blue haze under the hook
const GROUNDS = [{ from: 0, css: "radial-gradient(860px 760px at 540px 780px,#3b4454,#14161b 75%,#101113)" }, { from: 5.2, fade: 0.3, css: B.GROUND.dark() }];

// ---- pieces ----
const pic = (x, y, w, h, css = "", vb = "0 0 960 540") => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}"><use href="#sunset" width="960" height="540"/></svg>`;
const capFrame = (x, y, w, h, op = 1) => { const c = Math.min(44, w * 0.32, h * 0.32), k = 9, o = 4;
  const L = x - o, T = y - o, R = x + w + o, B = y + h + o;
  return svg(`<g fill="none" stroke="${RED}" opacity="${op}"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" stroke-width="5"/><path stroke-width="${k * 1.6}" d="M${L} ${T + c}V${T}H${L + c}M${R - c} ${T}H${R}V${T + c}M${R} ${B - c}V${B}H${R - c}M${L + c} ${B}H${L}V${B - c}"/></g>`); };
const tile = (x, y, s, o = {}) => { const d = Math.max(4, Math.round(s * 0.064)); let sh = ""; for (let i = 1; i <= d; i += Math.max(1, d / 14)) sh += `${i}px ${i}px 0 #06205f,`;
  return box(x, y, s, s, `border-radius:${s * 0.2}px;background:${BRUSH},linear-gradient(135deg,#5b8dff 0%,#1a55ea 32%,#0b38b4 70%,#072680);box-shadow:inset ${s * 0.012 + 1}px ${s * 0.012 + 1}px 0 #93acf8,${sh}${d}px ${d + s * 0.1}px ${s * 0.25}px rgba(47,87,207,.45);${o.css || ""}`,
    `<div style="position:absolute;inset:14%;border-radius:50%;border:${s * 0.065}px solid #f2f4fb"></div><div style="position:absolute;inset:29%;border-radius:50%;background:${o.off ? "#7c3239" : `radial-gradient(circle at 38% 32%,#ff8286,${RED} 60%)`};${o.off ? "" : `box-shadow:0 0 ${s * 0.12}px rgba(229,71,77,.8)`}"></div>` +
    (o.sheen ? `<div style="position:absolute;inset:0;border-radius:${s * 0.2}px;overflow:hidden"><div style="position:absolute;left:48%;top:-20%;width:17%;height:140%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:rotate(22deg)"></div></div>` : "")); };
// brushed metals: fine brush lines over a soft highlight, with a bright top-left bevel
const METAL = `background:${BRUSH},linear-gradient(135deg,#85888e 0%,#4a4d52 24%,#2b2d31 58%,#1c1d20 100%);box-shadow:inset 3px 3px 1px rgba(225,229,236,.62),inset -3px -3px 2px rgba(0,0,0,.65),0 5px 9px rgba(0,0,0,.6)`;
const PLATE = `background:${BRUSH},radial-gradient(75% 95% at 12% 4%,rgba(205,210,218,.5),transparent 70%),linear-gradient(160deg,#46494e,#2a2c30 50%,#1b1c1f);box-shadow:inset 3px 3px 1px #c3c7ce,inset -3px -3px 2px #0c0d0f`;
const headline = (d70 = 1) => txt(0, 196, 1080, 60, "LOOKS LIKE OBS.", "text-align:center;font-weight:600") + txt(0, 268, 1080, 128, `<span style="opacity:${d70}">70×</span> SMALLER.`, "text-align:center;font-weight:700;letter-spacing:-.02em");
// a css background, not an <img>: the same file drawn twice as <img> in one scene fails the check
const obsMark = (cx, cy, s, op) => box(cx - s / 2, cy - s / 2, s, s, `background:url(${LG}obs.svg) center/contain no-repeat;opacity:${op};filter:invert(1) drop-shadow(-2px -2px 0 #fff) drop-shadow(3px 4px 2px rgba(0,0,0,.8))`);
const cells = (gap) => { let h = ""; for (let r = 0; r < 7; r++) for (let c = 0; c < 10; c++) h += box(90 + c * 90 + gap / 2, 500 + r * 90 + gap / 2, 90 - gap, 90 - gap, `${METAL};filter:brightness(${(1.45 - (r / 6) * .45 - (c / 9) * .4).toFixed(2)})`); return h; };
const slab = (o = {}) => box(90, 500 + (o.dy || 0), 900, 630, `border-radius:20px;${PLATE},4px 14px 0 #141518,12px 50px 80px rgba(0,0,0,.7)`) + obsMark(540, 815 + (o.dy || 0), 380, o.mark ?? 1);
// the real app window, with the video playing in its preview and the picture-in-picture kept on top
const win = (dim = "") => box(58, 400, 964, 764, `outline:2.5px solid ${INK};${dim}`, `<img src="${S}site-app-window.png" style="position:absolute;left:0;top:0;width:964px;height:764px">` +
  pic(200.5, 112.5, 590, 331) + box(627, 319, 143, 109, `border-radius:6px;background:url(${S}site-app-window.png) -627px -319px / 964px 764px`));
const monitor = (inner, o = {}) => box(465, 720, 150, 64, "background:linear-gradient(#8f949c,#5f636b)") + box(370, 780, 340, 20, "border-radius:8px;background:#a8adb5;box-shadow:inset 0 2px 0 #e2e5ea") +
  box(140, 220, 800, 500, "border-radius:20px;background:linear-gradient(140deg,#d7dae0,#9a9fa8);box-shadow:inset 2px 2px 0 #fff,0 40px 80px rgba(0,0,0,.6)", box(14, 14, 772, 434, "border-radius:8px;background:#050607;overflow:hidden", inner) +
  txt(0, 458, 800, 28, "SAVED AS IT RECORDS", "text-align:center;color:#17181b;font-weight:600;letter-spacing:.06em") + box(752, 466, 14, 14, `border-radius:50%;background:${o.off ? "#555" : RED};${o.off ? "" : `box-shadow:0 0 14px ${RED}`}`));
const recScreen = pic(0, 0, 772, 434) + box(0, 0, 772, 434, `box-shadow:inset 0 0 0 5px ${RED}`) + txt(26, 22, 400, 40, `<span style="color:${RED}">●</span> 00:12:46`, "font-weight:600;text-shadow:0 0 10px #000,0 1px 4px #000");
const slices = (n, x0, y, gap, op = 1, lit = 7) => { let h = ""; for (let i = 0; i < n; i++) h += pic(x0 + i * (120 + gap), y, 120, 472, `opacity:${i < lit ? op : 0.45};${gap ? "box-shadow:inset 0 0 0 2px #fff,0 0 0 2px rgba(220,228,255,.55),8px 10px 0 #15171c" : ""}`, `${i * 137} 0 137 540`); return h; };
const osTile = (cx, y, logo, tag) => box(cx - 100, y, 200, 200, "border-radius:34px;background:linear-gradient(145deg,#fff,#dcdee4);box-shadow:inset 2px 2px 0 #fff,12px 14px 0 #9da1aa", `<img src="${LG}${logo}.svg" style="position:absolute;left:44px;top:44px;width:112px;height:112px;object-fit:contain">`) + (tag ? txt(cx - 100, y + 218, 212, 28, tag, "text-align:center;font-weight:600;letter-spacing:.05em") : "");
const name3d = txt(0, 836, 1080, 140, "Obs Lite", `text-align:center;font-weight:700;letter-spacing:-.03em;color:#fff;text-shadow:2px 2px 0 ${BLUE},4px 4px 0 ${BLUE},6px 6px 0 #2546ab,8px 8px 0 #1a3482`);
const plate = (cx, top, blue) => { const x = cx - 170, k = blue ? "b" : "g", hi = blue ? "#7fb0ff" : "#b4b8c0";
  return `<path d="M${x} ${top}l34 -22h340l-34 22z" fill="url(#t${k})"/><path d="M${x + 340} ${top}l34 -22v50l-34 22z" fill="${blue ? "#041a5c" : "#0d0e10"}"/><path d="M${x + 340} ${top}l34 -22" stroke="${hi}" stroke-width="2.5"/>` +
    `<rect x="${x}" y="${top}" width="340" height="50" fill="url(#m${k})"/><rect x="${x}" y="${top}" width="340" height="50" fill="url(#brush)"/><path d="M${x} ${top + 1.5}H${x + 340}" stroke="${hi}" stroke-width="3"/><path d="M${x + 1} ${top + 2}V${top + 49}" stroke="${hi}" stroke-opacity=".4" stroke-width="2"/><path d="M${x} ${top + 52}H${x + 340}" stroke="#000" stroke-width="5"/>` +
    `<circle cx="${x + 339}" cy="${top + 1}" r="15" fill="url(#gl${k})"/>`; };
const stack = (cx, n, blue) => { let g = ""; for (let i = 0; i < n; i++) g += plate(cx, 1064 - i * 56, blue); return svg(g); };
const base = (cx, blue) => svg(plate(cx, 1130, blue)) + (blue ? box(cx - 22, 1134, 44, 44, `border-radius:50%;background:${RED};box-shadow:0 0 0 5px #0b38b4,0 0 0 11px #f2f4fb`) : obsMark(cx, 1156, 44, 1));
const memHead = label(540, 206, "MEMORY · RECORDING 1080P60") + txt(0, 252, 1080, 26, "Developer’s own test, one Windows laptop", "text-align:center;color:#a5a7ab");
const half = svg(`<path d="M120 806H960" stroke="${INK}" stroke-width="4" stroke-dasharray="16 12"/>`) + txt(490, 760, 100, 30, "HALF", "text-align:center;font-weight:600;letter-spacing:.06em");
const n477 = txt(120, 336, 400, 64, "477 MB", "text-align:center;font-weight:700"), n198 = txt(560, 610, 440, 120, "198 MB", "text-align:center;font-weight:700;letter-spacing:-.04em");
const ROWS = ["Display 1 (1920×1080)", "Capture Cursor", "Stretch to 16:9", "Select Region…", "Vertical Region 9:16…"];
const menu = (st) => box(58, 850, 964, 440, "border-radius:14px;background:#fff;overflow:hidden;color:#15171d", ROWS.map((r, i) => { const on = i === 0 || (st === "press" && i === 4);
  return box(0, i * 88, 964, 88, `box-sizing:border-box;padding:24px 34px;font-size:34px;font-weight:500;border-bottom:2px solid #e8eaf0;background:${on ? BLUE : st === "hover" && i === 4 ? "#eaeffc" : "#fff"};color:${on ? "#fff" : "#15171d"}`, r + (i === 1 ? `<span style="position:absolute;right:34px">✓</span>` : "")); }).join(""));
// the Reels buttons and the sheen over the phone's picture
const phoneUi = (x) => svg(`<g fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" transform="translate(${x + 482} 0)"><path d="M0 800c-46-32-34-62-14-62 9 0 14 9 14 9s5-9 14-9c20 0 32 30-14 62z"/><path d="M-26 890a26 24 0 1 1 14 20l-16 5z"/><path d="M-26 978L26 960L8 1012L-2 988Z"/></g><circle cx="${x + 52}" cy="1098" r="24" fill="${BLUE}" stroke="#fff" stroke-width="4"/>`) + txt(x + 90, 1080, 300, 32, "yourname", "font-weight:600") + `<div style="position:absolute;left:${x}px;top:220px;width:540px;height:960px;overflow:hidden;border-radius:46px"><div data-sheen style="position:absolute;left:230px;top:-120px;width:90px;height:1200px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.32),transparent);transform:rotate(22deg)"></div></div>`;
const phone = (x, ui) => box(x - 20, 200, 580, 1000, "border-radius:64px;background:#0b0c0e;box-shadow:inset 3px 3px 0 #8d929c,inset -3px -3px 0 #34373d,16px 20px 60px rgba(0,0,0,.7)") + pic(x, 220, 540, 960, "border-radius:46px") + box(x + 200, 240, 140, 36, "border-radius:20px;background:#000") + box(x + 190, 1160, 160, 6, "border-radius:4px;background:#fff") +
  (ui ? phoneUi(x) : "");
// the two studio signs: metal lightboxes 820x330 on chains, REC in cobalt, LIVE in gunmetal
const screw = (x, y) => box(x - 13, y - 13, 26, 26, "border-radius:50%;background:linear-gradient(135deg,#c9ccd2,#3c3f44);box-shadow:inset 1px 1px 0 #fff,0 2px 4px #000", box(3, 11, 20, 4, "background:#111214;transform:rotate(35deg)"));
const chain = (x, y0, y1) => { let g = ""; for (let y = y0, i = 0; y < y1 - 6; y += 27, i++) g += i % 2 ? `<path d="M${x} ${y + 3}v28" stroke="#8d929b" stroke-width="8" stroke-linecap="round"/><path d="M${x - 1.5} ${y + 5}v22" stroke="#e8ebf0" stroke-width="2"/>` : `<rect x="${x - 10}" y="${y}" width="20" height="36" rx="10" fill="none" stroke="#6b6f77" stroke-width="7"/><path d="M${x - 11} ${y + 9}v18" stroke="#e0e3e9" stroke-width="2.5"/>`; return svg(g); };
const sign = (y, body, panel, css = "") => box(130, y, 820, 330, `border-radius:42px;background:${BRUSH},${body};box-shadow:inset 3px 3px 1px rgba(235,240,250,.75),inset -3px -3px 2px rgba(0,0,0,.6),5px 14px 0 #0c0d0f,10px 40px 70px rgba(0,0,0,.7);${css}`, screw(30, 30) + screw(790, 30) + screw(30, 300) + screw(790, 300) + panel);
const lamp = (bg, css, inner) => box(52, 48, 716, 234, `border-radius:22px;background:${bg};${css};display:flex;align-items:center;justify-content:center;gap:44px;font-size:180px;font-weight:800;letter-spacing:.02em;line-height:1`, inner);
const COB = "linear-gradient(135deg,#5b8dff 0%,#1a55ea 32%,#0b38b4 70%,#072680)", GUN = "linear-gradient(135deg,#85888e 0%,#4a4d52 24%,#2b2d31 58%,#1c1d20 100%)";
const recSign = (y, on) => (on ? box(40, y - 80, 1000, 490, "background:radial-gradient(closest-side,rgba(229,71,77,.55),transparent)") : "") + sign(y, COB, lamp(on ? "radial-gradient(circle at 50% 45%,#ff6a6f,#e5343b 60%,#b81d25)" : "#120b0d", on ? "box-shadow:inset 0 0 40px rgba(255,205,205,.6),0 0 60px rgba(229,71,77,.8)" : "box-shadow:inset 0 10px 26px #000",
  `<span style="width:128px;height:128px;box-sizing:border-box;border-radius:50%;border:17px solid ${on ? "#fff" : "#4b2a2e"};background:${on ? "#fff" : "#4b2a2e"};background-clip:content-box;padding:15px"></span><span style="color:${on ? "#fff" : "#4b2a2e"}">REC</span>`));
const liveSign = (y, st, css) => sign(y, GUN, lamp(st === "flicker" ? "linear-gradient(90deg,#8d949e 0%,#59606a 38%,#1d2024 62%,#15171a)" : "#0d0e10", "box-shadow:inset 0 10px 26px #000", st === "flicker" ? `<span><span style="color:#fff;text-shadow:0 0 30px #dfe8ff">LI</span><span style="color:#5a6068">VE</span></span>` : `<span style="color:#34373c">LIVE</span>`), css);
const hangRec = (y) => chain(230, -10, y + 6) + chain(850, -10, y + 6);
const mid = (y0, y1) => chain(230, y0, y1) + chain(850, y0, y1);
const tumble = (list, y0) => list.map(([x, y, r, s = 82, b = 0]) => box(x, y, s, s, `${METAL};transform:rotate(${r}deg);filter:blur(${b}px)`)).join("");
const falling = tumble([[80, 700, -8], [190, 830, 14], [300, 760, -20], [390, 930, 11], [700, 740, 9], [800, 860, -16], [900, 720, 22], [110, 1010, 24], [250, 1100, -12], [470, 1130, 20], [660, 1040, -23], [780, 1140, 12], [900, 1040, -9], [20, 1190, 18, 120, 7], [850, 1230, -20, 130, 7], [380, 1250, 9, 110, 6]]);
// small parts the scenes move on their own
const ghost = [[257, 511, 593, 334, "PREVIEW"], [85, 864, 291, 251, "SOURCES"], [384, 864, 339, 251, "AUDIO MIXER"], [731, 864, 289, 251, "CONTROLS"]].map(([x, y, w, h, s]) => box(x, y, w, h, "box-sizing:border-box;border:4px solid #fff;border-radius:8px") + txt(x, y + h / 2 - 16, w, 30, s, "text-align:center;font-weight:700;text-shadow:0 0 12px #000,0 0 12px #000")).join("") + label(540, 1200, "OBS STUDIO LAYOUT");
const grains = svg(Array.from({ length: 26 }, (_, i) => `<rect x="${972 + (i * 17) % 44}" y="${900 + i * 15}" width="${6 + (i % 4) * 3}" height="${6 + (i % 3) * 4}" fill="#c06a9b" transform="rotate(${i * 31} ${980 + (i * 17) % 44} ${900 + i * 15})"/>`).join(""));
const scanLine = box(0, 214, 772, 5, "background:#fff;box-shadow:0 0 30px #fff");
const playUi = svg(`<circle cx="540" cy="656" r="66" fill="rgba(10,11,14,.72)"/><path d="M520 622L578 656L520 690Z" fill="#fff"/>`) + box(140, 866, 800, 8, "background:rgba(255,255,255,.35)", box(0, 0, 150, 8, `background:${RED}`));
const fileName = txt(0, 940, 1080, 30, "2026-12-23 15-40-17.mp4", "text-align:center;font-family:ui-monospace,Consolas,monospace");
const nineLabel = txt(690, 560, 340, 120, "9:16", "font-weight:700;letter-spacing:-.04em") + txt(694, 706, 340, 38, "608 × 1080", "font-weight:500;color:#c9cacd");
const sizeTag = txt(58, 1200, 600, 40, "8.3 MB ON DISK", "font-weight:600;letter-spacing:.04em");
const obsSize = label(540, 1180, "OBS STUDIO · 588 MB ON DISK");
const sideL = pic(20, 420, 330, 542, "transform:rotate(-9deg);filter:brightness(.55)", "0 0 328 540");
const sideR = pic(735, 440, 330, 542, "transform:rotate(10deg);filter:brightness(.55)", "632 0 328 540");
const lastSign = chain(230, -280, 336) + chain(850, -280, 336) + recSign(330, 1);
const gapMark = svg(`<path d="M985 806V818M974 806H996M974 818H996" stroke="${INK}" stroke-width="5"/>`);
const obsDim = group(base(320) + stack(320, 12) + n477, "opacity:.45;filter:blur(6px)");

// ---- shared svg defs (gradients, the sample video) ----
const DEFS = `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0a2a"/><stop offset=".6" stop-color="#4a1a7c"/><stop offset="1" stop-color="#d6438f"/></linearGradient><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff08a"/><stop offset=".5" stop-color="#ffae5e"/><stop offset="1" stop-color="#ff4f97"/></linearGradient>
<pattern id="brush" width="90" height="7" patternUnits="userSpaceOnUse"><path d="M0 1H90" stroke="#fff" stroke-opacity=".1"/><path d="M0 4H70" stroke="#000" stroke-opacity=".28"/><path d="M20 6H90" stroke="#fff" stroke-opacity=".05"/></pattern>
${[["g", ["#1f2023", "#3a3c40", "#a2a4a9", "#4b4d52", "#1d1e21"], ["#53565c", "#b9bdc5", "#6d7077"], "#fff"], ["b", ["#04206e", "#0a3cc0", "#3d86ff", "#0b41cc", "#04216f"], ["#1c57e8", "#7fb0ff", "#2c69f2"], "#cfe0ff"]].map(([k, m, t, g]) => `<linearGradient id="m${k}">${m.map((c, i) => `<stop offset="${[0, .22, .42, .64, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient><linearGradient id="t${k}">${t.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")}</linearGradient><radialGradient id="gl${k}"><stop offset="0" stop-color="${g}"/><stop offset=".25" stop-color="${g}" stop-opacity=".45"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></radialGradient>`).join("")}
<symbol id="sunset" viewBox="0 0 960 540"><rect width="960" height="310" fill="url(#sky)"/><circle cx="480" cy="212" r="118" fill="url(#sun)"/>${[214, 232, 250, 268, 286].map((y, i) => `<rect x="350" y="${y}" width="260" height="${3 + i * 1.6}" fill="#8d2f86"/>`).join("")}<path d="M0 260L60 235L160 215L230 250L330 262L400 310H0ZM960 260L890 225L800 212L720 250L620 262L560 310H960Z" fill="#2a1152" stroke="#c65cf0" stroke-width="2"/><rect y="308" width="960" height="232" fill="#12041f"/><g stroke="#f04fc0" stroke-width="2.4">${Array.from({ length: 25 }, (_, i) => `<path d="M${480 + (i - 12) * 16} 308L${480 + (i - 12) * 118} 540"/>`).join("")}${[312, 320, 331, 346, 366, 393, 430, 480].map((y) => `<path d="M0 ${y}H960"/>`).join("")}</g><rect y="306" width="960" height="4" fill="#ffc0ee"/></symbol></defs></svg>`;

// ---- frames ----
const SC = [
 { id: "hook", name: "Hook", join: "Pull-out: the window turns out to be on a monitor", f: [
  { t: 0.13, hits: ["H01", "H02"], title: "The slab lands", what: "The OBS slab is already falling at frame 0. It lands heavy, with dust and a 5 px kick, no bounce. The headline is up with it.", sfx: "Deep metal thud",
    art: headline(.8) + slab({ mark: .35 }) + dust(540, 1140, 900),
    arrows: ["M540 420V486"] },
  { t: 1.8, hits: ["H03", "H04", "H05", "H06"], title: "70 cells", what: "The OBS mark lights on “OBS”, the size label pops on “alternative”. Score lines cut the slab and the cells part on “70”. One cell is 8.3 MB to true scale.", sfx: "One dry click",
    art: headline() + cells(4) + obsMark(540, 815, 380, .9) + obsSize },
  { t: 2.3, hits: ["H07"], title: "The frame opens", what: "The red capture frame fades up round the whole slab. Nothing else moves: the breath before the snap.", sfx: "Music dips",
    art: headline() + cells(4) + obsMark(540, 815, 380, .9) + capFrame(90, 500, 900, 630) + obsSize,
    arrows: ["M150 560L500 772", "M930 1070L660 860"] },
  { t: 2.9, hits: ["H08"], title: "Snap to one · POSTER", what: "The frame closes on one cell and it turns blue: it was Obs Lite all along. The other 69 fall away under gravity.", sfx: "Snap, rattle of metal",
    art: headline() + falling + tile(542, 772, 86) + capFrame(542, 772, 86, 86),
    arrows: ["M230 930V1080", "M850 960V1110"] },
  { t: 3.6, hits: ["H09", "H10"], title: "Opens into the app", what: "“8.3 MB ON DISK” pops beside the tile at 3.04. On “looks” the tile’s own rect opens into the real app window and the headline leaves.",
    art: win() + sizeTag,
    arrows: ["M585 780L200 470", "M600 850L930 1100"] },
  { t: 4.3, hits: ["H11", "H12", "H13"], title: "Same layout as OBS", what: "Four outlines of the OBS layout slide in from the right and register on the preview and docks on “OBS.” They clear at 4.72.", sfx: "Soft double click",
    art: win("filter:brightness(.62)") + ghost,
    arrows: ["M1050 680H880"] },
 ] },
 { id: "twist", name: "Twist", join: "The saved video card turns over", f: [
  { t: 5.95, hits: ["H14", "H15"], title: "Saved as it records", what: "The pull-out lands on a monitor that is recording. Finished pieces of the video slide out under it, faster and faster, seven by 6.24.",
    art: monitor(recScreen) + slices(5, 64, 830, 10),
    arrows: ["M790 830V1010"] },
  { t: 6.4, hits: ["H16"], title: "The PC crashes", what: "On “crashes” the picture shrinks to a line, then black. The power lamp dies. Piece 8 was still being written.", sfx: "Power-down, music cuts out",
    art: monitor(scanLine, { off: 1 }) + slices(7, 64, 830, 10, .8) + pic(974, 830, 40, 472, "opacity:.8", "0 0 46 540") },
  { t: 6.95, hits: ["H17", "H18"], title: "Only the last bit is lost", what: "Piece 8 cracks and falls away in grains. Then a hold on a dead monitor and seven dim pieces.", sfx: "Silence from 7.10",
    art: monitor("", { off: 1 }) + slices(7, 64, 830, 10, .45) + grains,
    arrows: ["M994 1080V1270"] },
  { t: 8.28, hits: ["H19"], title: "The video lights up", what: "The monitor drops back. The pieces light left to right and rise to the centre. The red frame stands loose round them.",
    art: box(0, 0, 1080, 1920, "filter:blur(8px);opacity:.3;transform:translateY(120px)", monitor("", { off: 1 })) + slices(7, 90, 420, 10) + capFrame(64, 392, 952, 528),
    arrows: ["M130 980V930", "M950 980V930"] },
  { t: 8.95, hits: ["H20", "H21"], title: "It survives", what: "On “survives.” the frame snaps shut and pushes the pieces into one picture, no seams. At 8.92 it plays, with its real file name.", sfx: "Snap, warm note, music back",
    art: pic(120, 420, 840, 472) + capFrame(120, 420, 840, 472) + playUi + fileName,
    arrows: ["M40 656H98", "M1040 656H982"] },
 ] },
 { id: "meet", name: "Meet", join: "The blue tile lies down as a base", f: [
  { t: 9.6, hits: ["H22"], title: "The card turns", what: "The video card turns on its upright axis. Its back is the blue Obs Lite tile, and the red frame folds into the white ring.",
    art: tile(320, 340, 440, { off: 1, css: "transform:perspective(1100px) rotateY(-52deg)" }),
    arrows: ["M250 380C330 250 700 250 830 370"] },
  { t: 10.75, hits: ["H23", "H24", "H25"], title: "Name", what: "The red dot lights at 9.95. The name rises in on “OBS”, and one sheen crosses the tile on “Lite,”.", sfx: "Record beep",
    art: tile(320, 340, 440, { sheen: 1 }) + name3d,
    arrows: ["M380 290H690"] },
  { t: 12.15, hits: ["H26", "H27"], title: "Windows and Linux", what: "Each tile drops 120 px onto its own word, with dust and no bounce.", sfx: "Two soft knocks",
    art: tile(320, 340, 440) + name3d + osTile(330, 1040, "windows", ".EXE") + osTile(750, 1040, "linux", "FLATPAK") + dust(750, 1240, 190),
    arrows: ["M900 960V1110"] },
 ] },
 { id: "memory", name: "Memory", join: "Five blue plates become five menu rows", f: [
  { t: 13.4, hits: ["H28", "H29", "H30"], title: "OBS piles up", what: "Two bases stand side by side. Grey plates, about 40 MB each, drop onto the OBS base faster and faster. The twelfth lands on “it”.", sfx: "Ticks, rising",
    art: memHead + base(320) + base(760, 1) + stack(320, 7) + svg(plate(320, 470) + plate(320, 590)) + dust(320, 1186, 330),
    arrows: ["M560 420V640"] },
  { t: 14.2, hits: ["H31", "H32"], title: "The half line", what: "Four blue plates land one at a time. A dashed line marks half of OBS’s height on “under”.", sfx: "Slower ticks",
    art: memHead + base(320) + base(760, 1) + stack(320, 12) + stack(760, 4, 1) + half + n477,
    arrows: ["M140 820H470"] },
  { t: 14.55, hits: ["H33"], title: "Under half", what: "The fifth plate lands on “half” and stays under the line. 198 MB lands above it. No sixth plate comes.", sfx: "Tick",
    art: memHead + base(320) + base(760, 1) + stack(320, 12) + stack(760, 5, 1) + half + n477 + n198 + dust(760, 836, 320) },
  { t: 15.45, hits: ["H34", "H35"], title: "The gap", what: "A mark measures the clear space under the line. OBS dims on its name, then a hold on the blue stack.",
    art: memHead + obsDim + base(760, 1) + stack(760, 5, 1) + half + n198 + gapMark },
 ] },
 { id: "vertical", name: "Vertical", join: "Conveyor: phone up, signs up under it", f: [
  { t: 16.55, hits: ["H36", "H37"], title: "Plates become the menu", what: "The five plates fan out into the source menu. The recording picture enters above, framed in red. The cursor heads for the last row.",
    art: pic(58, 270, 964, 542) + capFrame(58, 270, 964, 542) + menu("hover") + cursor(560, 1236),
    arrows: ["M960 1370C900 1310 760 1280 640 1262"] },
  { t: 16.75, hits: ["H38"], title: "Click", what: "The cursor presses “Vertical Region 9:16…” on “record”. The row fills blue, then the menu closes and everything rests.", sfx: "Mouse click, music dips",
    art: pic(58, 270, 964, 542) + capFrame(58, 270, 964, 542) + menu("press") + cursor(560, 1236) },
  { t: 17.35, hits: ["H39"], title: "Snap to 9:16 · CLIMAX", what: "The frame snaps to the middle 9:16 slice. The two sides break off along its edges and fall.", sfx: "Biggest snap, sub hit",
    art: sideL + sideR + pic(387.5, 270, 305, 542) + capFrame(387.5, 270, 305, 542),
    arrows: ["M180 990V1180", "M900 1010V1200"] },
  { t: 17.95, hits: ["H40"], title: "Full height", what: "The slice comes forward to 540 × 960 with 9:16 beside it.",
    art: pic(100, 220, 540, 960) + capFrame(100, 220, 540, 960) + nineLabel },
  { t: 18.85, hits: ["H41", "H42"], title: "Ready for Reels", what: "A phone closes round the picture on “ready” as both glide to the centre. The Reels buttons pop on “Reels.”, then one sheen.",
    art: phone(270, 1),
    arrows: ["M130 700H232"] },
 ] },
 { id: "limit", name: "Limit", join: "Whip left into the CTA", f: [
  { t: 19.5, hits: ["H43", "H44"], title: "Two studio signs", what: "The phone goes up and two metal signs come up under it on chains, both dark. REC is cobalt with the Obs Lite ring and dot. LIVE is gunmetal.",
    art: hangRec(330) + mid(655, 806) + recSign(330) + liveSign(800),
    arrows: ["M1010 1260V1080"] },
  { t: 19.98, hits: ["H45"], title: "It records", what: "REC switches on, full red, exactly on “records,”. Everything else stays dark.", sfx: "Switch clunk, record beep",
    art: hangRec(330) + mid(655, 806) + recSign(330, 1) + liveSign(800) },
  { t: 20.72, hits: ["H46"], title: "LIVE tries", what: "On “no” the LIVE sign flickers. Half of it catches, then it fails.", sfx: "Electric buzz",
    art: hangRec(330) + mid(655, 806) + recSign(330, 1) + liveSign(800, "flicker") },
  { t: 21.0, hits: ["H47"], title: "No streaming", what: "On “streaming.” LIVE goes dead and its left chain snaps. The sign swings down on the other chain, which lets go, and it falls out.", sfx: "Chain snap",
    art: hangRec(330) + mid(655, 700) + chain(850, 655, 806) + recSign(330, 1) + liveSign(800, "", "transform-origin:720px 6px;transform:rotate(-13deg)"),
    arrows: ["M70 890C62 980 74 1050 92 1110"] },
  { t: 21.55, hits: ["H48"], title: "Only REC", what: "The camera moves to the one sign left, still lit. It holds there until the whip.",
    art: `<div style="position:absolute;inset:0;transform:translateY(235px) scale(1.1);transform-origin:540px 495px">${lastSign}</div>` },
 ] },
 { id: "cta", name: "CTA", f: [
  { t: 22.6, hits: ["H49", "H50"], title: "Comment OBS", what: "The kit’s default CTA whips in. “OBS” gets its lime underline. Nothing is added.",
    art: cta("before") },
  { t: 23.8, hits: ["H51", "H52"], title: "The click", what: "The kit’s cursor clicks Comment, then the frame holds to the end at 27.12.", sfx: "Mouse click",
    art: cta("after") },
 ] },
];

const { FRAMES, DEFS: D, CSS, write } = B.book({ title: "Obs Lite", lead: "The red capture frame picks the one part that stays, and everything outside it falls away. It snaps shut three times: “smaller,” “survives.” and “vertical”.", SC, GROUNDS, DEFS });
module.exports = {
  RED, BLUE, INK, pic, capFrame, tile, METAL, PLATE, headline, obsMark, cells, slab, win, monitor, recScreen, slices, 
  osTile, name3d, plate, stack, base, memHead, half, n477, ROWS, menu, phone, phoneUi, screw, chain, sign, lamp, COB, recSign, 
  liveSign, hangRec, mid, tumble, falling, n198, GUN, ghost, grains, scanLine, playUi, fileName, nineLabel, sizeTag, 
  obsSize, sideL, sideR, lastSign, gapMark, obsDim,
  FRAMES, GROUNDS, DEFS: D, CSS,
};
if (require.main === module) write();
