// The kit's scene library: colour tokens, the scene shell and its timeline helpers (the move list, DESIGN.md 0.2),
// word cues, the fixed CTA, drop dust, frame swap / frame drop and screenshot regions. Scenes get it as `L`.
// The pictures themselves are drawn in storyboard/make-storyboard.cjs (with art.cjs, lit.cjs, light.cjs), not here.

// colour tokens (DESIGN.md 2)
const T = {
  paper: "#0E0F11", hi: "#18191C", rule: "#34363B", g500: "#202124", g900: "#0A0B0C", dark: "#4A4C51",
  ink: "#ECEBE6", lime: "#D3F654", on: "#0E0F11",
};

const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
// a line of svg text. o = { size (30), w (400), fill, a (anchor), ls }
const txt = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-family="Inter" font-size="${o.size || 30}" font-weight="${o.w || 400}" fill="${o.fill || T.ink}" text-anchor="${o.a || "start"}" letter-spacing="${o.ls == null ? "0.04em" : o.ls}">${s}</text>`;
const check = (x, y, s, sw) => `<path d="M${r1(x)} ${r1(y + s * 0.5)} L${r1(x + s * 0.38)} ${r1(y + s * 0.85)} L${r1(x + s)} ${r1(y + s * 0.1)}" fill="none" stroke="${T.on}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
// check tag: lime parallelogram + ink check; "x" = dark tag + paper cross; "plus" = lime tag + ink plus
const tagInner = (kind) => {
  const pg = (fill) => `<polygon points="14,2 56,2 44,38 2,38" fill="${fill}" stroke="${T.ink}" stroke-width="2.5" stroke-linejoin="round"/>`;
  if (kind === "x") return pg(T.dark) + `<path d="M21 12 L37 28 M37 12 L21 28" fill="none" stroke="${T.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
  if (kind === "plus") return pg(T.lime) + `<path d="M29 10 V30 M19 20 H39" fill="none" stroke="${T.on}" stroke-width="3.5" stroke-linecap="round"/>`;
  return pg(T.lime) + check(17, 9, 22, 3.5);
};
// the cursor's arrow (46 x 62 box)
const POINTER = `<path d="M3 3 L3 50 L15 39 L24 58 L33 54 L24 35 L41 35 Z" fill="${T.ink}" stroke="${T.on}" stroke-width="2.5" stroke-linejoin="round"/>`;
// a region read off the source PNG -> px of the shot as shown (and zoomed), for highlight boxes and zoom origins
const regionOf = (rect, srcW, sw, o = {}) => {
  const k = sw / srcW, s = o.zoom || 1, [ox, oy] = o.origin || [0, 0];
  return [r1(ox + (rect[0] * k - ox) * s), r1(oy + (rect[1] * k - oy) * s), r1(rect[2] * k * s), r1(rect[3] * k * s)];
};

// ---------- eases ----------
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
// in: exits (accelerate away);
// cam: camera moves; flow: trim paths / tubes drawing on.
const EZ = {
  out: [0.16, 1, 0.3, 1], outQ: [0.22, 1, 0.36, 1], inOut: [0.65, 0, 0.35, 1], in: [0.55, 0, 1, 0.45],
  cam: [0.45, 0, 0.55, 1], flow: [0.4, 0, 0.2, 1],
};

// a camera move settles within SETTLE s, then holds
const SETTLE = 1.1;
const camOf = (c) => ({ s: c && c.s ? c.s : 1, x: c && c.x ? c.x : 0, y: c && c.y ? c.y : 0 });
// motion blur on an element that travels fast (an attribute; runtime assets/js/motion-blur.js). Its copies freeze the
// element's contents, so only put it on things whose inside doesn't animate.
const MB = (n = 12) => `data-hf-motion-blur='{"shutterAngle":360,"shutterPhase":-180,"samplesPerFrame":${n}}'`;

// ---------- shell ----------
const CSS = `
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter-var.woff2") format("woff2"); font-weight: 100 900; }
    #root { position: absolute; inset: 0; overflow: hidden; color: ${T.ink}; font-family: "Inter", sans-serif; }
    .stage, .cam { position: absolute; inset: 0; }
    .cam { transform-origin: 50% 45%; }
    .lift { position: absolute; left: 0; width: 1080px; height: 1920px; } /* the scene's art layer; its top = the scene's lift */
    .art { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; } /* the full-frame svg inside .lift (the scene's svg string) */
    .win { position: absolute; background: ${T.hi}; border: 2.5px solid ${T.ink}; overflow: hidden; } /* window or screenshot frame: hi fill, 2.5px ink edge; border-box, so it holds (w - 5) x (h - 5) */
    .ctr { position: absolute; left: 0; width: 1080px; display: flex; justify-content: center; } /* full-width row that centres its child (CTA url, follow line) */
    .ftxt { font-size: 56px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.15; } /* the CTA follow line, Inter 600 56px */
    .hl { position: relative; white-space: nowrap; }
    .hl i { position: absolute; left: -6px; right: -6px; bottom: 2px; height: 20px; background: ${T.lime}; border: 2.5px solid ${T.on}; transform-origin: 0% 50%; }
    .hl b { position: relative; font-weight: inherit; }
    .btn { position: absolute; width: 420px; height: 92px; }
    .bst { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 18px; border: 2.5px solid ${T.ink}; font-size: 36px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; }
    .bst.on { background: ${T.ink}; color: ${T.hi}; }
    .bst.off { background: ${T.hi}; color: ${T.ink}; opacity: 0; }
    .over { position: absolute; inset: 0; } /* the stage's screen layer above the camera (a scene's over html) */
    .wc { position: absolute; inset: 0; } /* a window's contents layer (#id-c), the thing wipeIn / wipeOut clip */
`;
// shared timeline helpers (seek-safe: only fromTo/to tweens on a paused timeline)
const HELPERS = `
      const q = (s) => document.querySelectorAll(s);
      const bz = ${BZ_SRC};
      const E = {${Object.entries(EZ).map(([k, v]) => ` ${k}: bz(${v.join(", ")})`).join(",")} };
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
      // clip reveals: left -> right in, and out toward the right
      const wipeIn = (s, at, dur = 0.3, st = 0) => tl.fromTo(s, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: dur, ease: E.out, stagger: st }, at);
      const wipeOut = (s, at, dur = 0.18, st = 0) => tl.fromTo(s, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 100%)", duration: dur, ease: E.in, stagger: st, immediateRender: false }, at);
      const away = (s, at, dy = -24, dur = 0.18, st = 0) => tl.fromTo(s, { y: 0, opacity: 1 }, { y: dy, opacity: 0, duration: dur, ease: E.in, stagger: st, immediateRender: false }, at);
      // drop-in: an element or a list falls dy px into place with a short fade.
      // The from-state is set once at build and both moves are .to tweens, so the pair never trips
      // gsap_repeated_fromto_without_baseline. o = { dy (-40), dur (0.5), fade (0.1), stagger (0), ease (E.out) }
      const dropIn = (s, at, o = {}) => {
        const dy = o.dy == null ? -40 : o.dy, dur = o.dur || 0.5, fade = o.fade || 0.1, st = o.stagger || 0;
        gsap.set(s, { y: dy, opacity: 0 });
        tl.to(s, { y: 0, duration: dur, ease: o.ease || E.out, stagger: st }, at);
        tl.to(s, { opacity: 1, duration: fade, ease: "none", stagger: st }, at);
      };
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
      // ---- transitions (every one blurs while it moves and is sharp at rest) ----
      // a CSS blur filter value of n px (motion only, never a resting look)
      const BL = (n) => "blur(" + n + "px)";
      // component entrance: fade + scale 0.95 + rise + blur 12 -> sharp, E.out. For drawn windows, cards,
      // tag rows and readouts that arrive on their word. o = { y (60), s (0.95), d (0.3), blur (12), stagger }
      const enter = (s, at, o = {}) => tl.fromTo(s, { opacity: 0, y: o.y == null ? 60 : o.y, scale: o.s || 0.95, filter: BL(o.blur == null ? 12 : o.blur) },
        { opacity: 1, y: 0, scale: 1, filter: BL(0), duration: o.d || 0.3, ease: E.out, stagger: o.stagger || 0, transformOrigin: "50% 50%" }, at);
      // component exit: fade + scale down + blur, E.in, about 40% of an entrance; overlap the next entrance
      const exit = (s, at, o = {}) => tl.fromTo(s, { opacity: 1, scale: 1, y: 0, filter: BL(0) },
        { opacity: 0, scale: o.s || 0.95, y: o.y || 0, filter: BL(o.blur == null ? 12 : o.blur), duration: o.d || 0.2, ease: E.in, stagger: o.stagger || 0, transformOrigin: "50% 50%", immediateRender: false }, at);
      // list rows and small parts: a 16px rise with a light blur, staggered 0.06
      const rows = (s, at, o = {}) => enter(s, at, { y: 16, s: 1, d: 0.25, blur: 8, stagger: 0.06, ...o });
      // text or a label blurs in where it stands, no move; stagger 0.067 across several
      const blurIn = (s, at, o = {}) => tl.fromTo(s, { opacity: 0, filter: BL(o.blur || 8) }, { opacity: 1, filter: BL(0), duration: o.d || 0.2, ease: E.out, stagger: o.stagger == null ? 0.067 : o.stagger }, at);
      // chips, tags, badges, checks as a blur pop: scale 0.6 -> 1 with a blur, E.out (no overshoot); o = { from (0.6), d (0.22), stagger }
      const bpop = (s, at, o = {}) => tl.fromTo(s, { opacity: 0, scale: o.from || 0.6, filter: BL(8) },
        { opacity: 1, scale: 1, filter: BL(0), duration: o.d || 0.22, ease: E.out, stagger: o.stagger || 0, transformOrigin: "50% 50%" }, at);
      // swap one element for another on the same spot: the old blurs out, the new blurs in 0.08 s later
      const swap = (a, b, at) => {
        tl.fromTo(a, { opacity: 1, filter: BL(0) }, { opacity: 0, filter: BL(8), duration: 0.14, ease: E.in, immediateRender: false }, at);
        tl.fromTo(b, { opacity: 0, filter: BL(8) }, { opacity: 1, filter: BL(0), duration: 0.16, ease: E.out }, at + 0.08);
      };
      // number roll-up: the text of sel counts from -> to over [a, b], en-US separators, tabular figures.
      // o = { dec (0), prefix, suffix, ease (E.outQ) }
      const count = (sel, from, to, a, b, o = {}) => {
        const el = document.querySelector(sel), pv = { v: from };
        const paint = () => { if (el) el.textContent = (o.prefix || "") + Number(pv.v).toLocaleString("en-US", { minimumFractionDigits: o.dec || 0, maximumFractionDigits: o.dec || 0 }) + (o.suffix || ""); };
        tl.fromTo(pv, { v: from }, { v: to, duration: Math.max(0.05, b - a), ease: o.ease || E.outQ, onUpdate: paint, onStart: paint }, a);
      };
      // world flip, out side: the whole scene (its .lift) whips up with a vertical smear: y -300,
      // scaleY 1.6, blur 18, fade, 0.18 s E.in. Call at D - 0.2 and return fade: false; the next scene calls whipIn + flash.
      const whipOut = (p, at, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { y: 0, scaleY: 1, opacity: 1, filter: BL(0) },
        { y: o.y || -300, scaleY: 1.6, opacity: 0, filter: BL(18), duration: 0.18, ease: E.in, transformOrigin: "50% 50%", immediateRender: false }, at);
      // world flip, in side: the scene lands from below out of the smear: y 70, scaleY 1.3, blur 12
      // -> rest, 0.35 s E.out. Call at 0.02 (with flash at 0). o.sel = one element instead of the whole scene.
      const whipIn = (p, at, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { y: o.y || 70, scaleY: 1.3, opacity: o.fade === false ? 1 : 0, filter: BL(12) },
        { y: 0, scaleY: 1, opacity: 1, filter: BL(0), duration: o.d || 0.35, ease: E.out, transformOrigin: "50% 50%" }, at);
      // the world flip's one-frame mid-grey flash (#8a8a8a over the whole frame; put L.flashLayer(p) in the scene's over)
      const flash = (p, at = 0) => { tl.set("#" + p + "-fx", { opacity: 1 }, at); tl.to("#" + p + "-fx", { opacity: 0, duration: 0.1, ease: E.out }, at + 0.04); };
      // focus pull, out side: the scene blurs and grows a touch as it fades (scale 1.06, blur 14,
      // 0.35 s E.in). For a cut between two unrelated pictures.
      const focusOut = (p, at, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { opacity: 1, scale: 1, filter: BL(0) },
        { opacity: 0, scale: o.s || 1.06, filter: BL(o.blur || 14), duration: o.d || 0.35, ease: E.in, transformOrigin: "540px 805px", immediateRender: false }, at);
      // focus pull, in side: the next scene comes into focus from scale 0.94 and blur 14, 0.3 s E.out
      const focusIn = (p, at = 0, o = {}) => tl.fromTo(o.sel || "#" + p + "-lift", { opacity: 0, scale: o.s || 0.94, filter: BL(o.blur || 14) },
        { opacity: 1, scale: 1, filter: BL(0), duration: o.d || 0.3, ease: E.out, transformOrigin: "540px 805px" }, at);
      // zoom into an object (going inside a thing): the scene's .lift scales up about the object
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
// HELPERS as they go into every scene, without the comment lines (HyperFrames' lint warns above 300 lines a composition)
const HELPERS_RUN = HELPERS.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
// a rect [x, y, w, h] that covers the whole screen, for full-bleed shots
const fullBleed = () => [0, 0, 1080, 1920];
// the world flip's flash layer: a full-frame mid-grey sheet; put it in the receiving scene's over
// ids: #<p>-fx · starts: hidden; flash(p, 0) shows it for one frame and fades it
const flashLayer = (p) => `<div id="${p}-fx" data-layout-ignore data-layout-allow-overlap style="position:absolute;inset:0;background:#8a8a8a;opacity:0;z-index:20"></div>`;
// the scene shell. over: html above the camera · cam: { s, x, y, t0, t1 }, one eased move (without it: a 6 px rise)
// · fade: false = no fade-out at the end (every scene made with board.cjs)
function scene({ id, p, dur, lift, svg, html = "", anim, over = "", cam, fade = true }) {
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
    <div id="${p}-stage" class="clip stage" data-layout-allow-overflow ${/<video/.test(html) ? "" : `data-start="0" data-duration="${dur}" data-track-index="1" `}>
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
// the CTA keyword: reel.json cta.keyword, else the quoted word after "Comment" in the scene's spoken words
function ctaKey(sc, cfg = {}) {
  let kw = cfg.keyword;
  if (!kw) {
    const said = (sc.words || []).map((w) => w.text).join(" "), m = said.match(/comment\s+["“'‘]([^"”'’]+)["”'’]/i);
    if (m) kw = m[1];
    else { const ws = sc.words || [], i = ws.findIndex((w) => keyOf(w.text) === "comment"); if (i >= 0 && ws[i + 1]) kw = String(ws[i + 1].text).replace(/[^\w-]/g, ""); }
  }
  if (!kw) throw new Error(`${sc.id}: the CTA needs a keyword: put Comment "KEYWORD" in the CTA line or set reel.json cta.keyword`);
  return String(kw).toUpperCase();
}
// the CTA's drawing, shared by the scene and the storyboard (storyboard-lib's cta()), so both are the same frame.
// p = the scene's id prefix; o = { kw, state, shot, shotH }: state "before" / "after" draws it at rest, without ids,
// before or after the click; without a state it is the scene's html, ready to animate
function ctaArt(p, o) {
  const RW = 959, RH = Math.round((RW * (o.shotH || 1300)) / 2560), y = 370 + RH + 5 + 60, rest = o.state, done = rest === "after";
  const id = (x) => (rest ? "" : ` id="${p}-${x}"`), op = (on) => (rest ? ` style="opacity:${on ? 1 : 0}"` : "");
  return `<div class="cta-art">` +
    `<div${id("repo")} class="win" style="left:58px;top:370px;width:964px;height:${RH + 5}px"><img src="${o.shot || "assets/shots/repo-header.png"}" alt="" style="position:absolute;left:0;top:0;width:${RW}px;height:${RH}px"></div>` +
    `<div class="ctr" style="top:${y}px"><div${id("ft")} class="ftxt">Comment <span class="hl"><i${id("ul")}></i><b>${o.kw}</b></span></div></div>` +
    `<div${id("btn")} class="btn" style="left:330px;top:${y + 112}px">` +
    `<div${id("bA")} class="bst on"${op(!done)}><svg width="58" height="40" viewBox="0 0 58 40">${tagInner("plus")}</svg><span>Comment</span></div>` +
    `<div${id("bB")} class="bst off"${op(done)}><svg width="58" height="40" viewBox="0 0 58 40">${tagInner()}</svg><span>Commented</span></div></div>` +
    (rest === "before" ? "" : `<svg${id("cur")} width="46" height="62" viewBox="0 0 46 62" style="position:absolute;left:700px;top:${y + 174}px">${POINTER}</svg>`) + `</div>`;
}
// the CTA scene: the repo page, "Comment KEYWORD" with the lime underline, the cursor clicks Comment -> Commented.
// cfg = reel.json cta: { keyword?, shot?, shotH? (repo-header.png's height at 2560 wide, 1300) }
function ctaScene(sc, cfg = {}) {
  const { p, dur } = sc, kw = ctaKey(sc, cfg), B = r2(sc.at("comment") + 0.02), b = (d) => r2(B + d);
  if (dur < B + 2.6) throw new Error(`${sc.id}: scene too short for the Comment click (dur ${dur}, needs ${b(2.6)})`);
  const anim = `
      tl.fromTo("#${p}-repo", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, ${b(0.03)});
      fadeUp("#${p}-ft", ${b(0.48)}, 16, 0.4);
      wipe("#${p}-ul", ${b(0.88)}, 0.4);
      tl.fromTo("#${p}-btn", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.4, ease: "power2.out" }, ${b(1.03)});
      tl.fromTo("#${p}-cur", { x: 170, y: 140, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, ${b(1.33)});
      tl.to("#${p}-cur", { scale: 0.88, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut", transformOrigin: "0% 0%" }, ${b(1.98)});
      tl.to("#${p}-btn", { scale: 0.95, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, ${b(1.98)});
      tl.set("#${p}-bA", { opacity: 0 }, ${b(2.04)});
      tl.set("#${p}-bB", { opacity: 1 }, ${b(2.04)});
      pop("#${p}-bB svg", ${b(2.08)});`;
  return { cam: { s: 1, x: 0, y: 0 }, lift: 0, svg: "", html: ctaArt(p, { ...cfg, kw }), anim };
}

// placeholder for a scene whose file doesn't exist yet (shows up in preview so nothing is forgotten)
const todoScene = (sc) => ({
  lift: 0, html: "",
  svg: `<g id="${sc.p}-todo">${txt(540, 805, `TODO: ${sc.id.toUpperCase()}`, { a: "middle" })}</g>`,
  anim: `\n      fadeUp("#${sc.p}-todo", 0.1);`,
});

// ---------- drops and screenshot frames ----------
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
  T, r1, r2, r3, txt, check, tagInner, POINTER, regionOf, BZ_SRC, EZ, SETTLE, MB,
  CSS, HELPERS, HELPERS_RUN, scene, fullBleed, flashLayer, keyOf, makeCues, ctaKey, ctaArt, ctaScene, todoScene,
  dust, dustAt, dropDust, frameSwap, frameDrop,
};
