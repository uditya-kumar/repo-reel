// Sound effects, synthesized (nothing downloaded), timed by the direction's hit list.
//   node sfx.mjs <projectDir>          build the track: script/sfx.cjs -> assets/audio/sfx.wav -> index.html
//   node sfx.mjs <projectDir> --redo   make script/sfx.cjs again from direction.md (hand edits to it are lost)
//   node sfx.mjs --list                the sounds and the cue syntax
// The first run makes script/sfx.cjs from the ```sfx block in direction.md (/reel-direction writes it, hits.mjs checks it
// with parseCues below) and names every cue whose hit was built at another time than planned. assemble.mjs builds the
// track again, so effects and music silences stay through an audio rebuild.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { CFG, projectDir, need, rd, r2, ok, warn, fail } from "./_common.mjs";

const SR = 48000, TAU = Math.PI * 2;
// g = level, dur = seconds (sounds that have a length), pre = starts this many seconds before its hit ("dur" = ends on it),
// hz = pitch that @ sets
export const SOUNDS = {
  tick: { g: 0.2, hz: 1900, for: "a small dry part landing, one item" },
  ticks: { g: 0.18, dur: 0.4, for: "a fast run of ticks, pitch rising: x6 = how many" },
  glassTick: { g: 0.2, for: "a short glass tap" },
  click: { g: 0.3, for: "the cursor, a button, parts clicking shut" },
  clunk: { g: 0.3, hz: 210, for: "a switch or lamp; @120 = low: refused, broken" },
  snap: { g: 0.35, for: "a frame, a chain or a lock snapping" },
  pop: { g: 0.2, hz: 520, for: "a tag, label or card appearing" },
  ping: { g: 0.15, hz: 1568, for: "one clean note: a light, a badge" },
  rise: { g: 0.16, for: "two notes up: done, success" },
  chime: { g: 0.12, for: "three soft notes: the name or logo" },
  thud: { g: 0.45, for: "a dull heavy landing" },
  metal: { g: 0.4, for: "a heavy metal landing" },
  whoosh: { g: 0.25, dur: 0.3, pre: 0.1, for: "a whip, a camera move, a spread" },
  inhale: { g: 0.14, dur: 0.25, pre: "dur", for: "the wind-up: swells and stops dead on its hit" },
  pour: { g: 0.34, dur: 0.4, for: "a wet suck: out = eases out, in = starts slow and rushes" },
  rattle: { g: 0.3, dur: 0.5, pre: "dur", for: "a shiver building up to its hit" },
  shatter: { g: 0.8, for: "glass breaking: the climax only" },
};
const SYNTAX = `H06 | inhale; pour 0.44        cue = a hit id, then its sounds (";" between two)
after a sound: 0.44 = seconds · +2f / -3f = moved by frames · @760 = pitch · x6 = how many (ticks) · in (pour) · loud / soft
silence H39-H42                the music drops out between two hits (or seconds: 20.86-22.88)
A whoosh starts 3 frames before its hit by itself; inhale and rattle end on theirs.`;

const block = (md) => (md.replace(/\r\n/g, "\n").match(/```sfx\n([\s\S]*?)```/) || [])[1];

// the ```sfx block as cues in reel seconds; hits = [{ id, t }]. null when the brief has no block
export function parseCues(md, hits) {
  const src = block(md);
  if (src === undefined) return null;
  const at = new Map(hits.map((h) => [h.id, h.t])), cues = [], silences = [], errors = [];
  const time = (x) => (/^H\d+$/i.test(x) ? at.get(x.toUpperCase()) : Number(x));
  for (const raw of src.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const q = line.match(/^silence\s+(\S+?)\s*[-–]\s*(\S+)/i);
    if (q) {
      const a = time(q[1]), b = time(q[2]);
      if (!(b > a)) errors.push(`"${line}": needs two hits or times, the first one earlier`);
      else silences.push({ from: a, to: b, ids: [q[1], q[2]].filter((x) => /^H/i.test(x)).map((x) => x.toUpperCase()) });
      continue;
    }
    const [id, list = ""] = line.split("|").map((x) => x.trim()), t = at.get(id.toUpperCase());
    if (t === undefined) { errors.push(`"${line}": ${id} is not in the hit list`); continue; }
    if (!list) errors.push(`"${line}": no sound named`);
    for (const part of list.split(";").map((x) => x.trim()).filter(Boolean)) {
      const [name, ...args] = part.split(/\s+/), D = Object.hasOwn(SOUNDS, name) ? SOUNDS[name] : null;
      if (!D) { errors.push(`${id}: no sound "${name}" (${Object.keys(SOUNDS).join(" ")})`); continue; }
      const c = { id: id.toUpperCase(), hit: t, name, dur: D.dur, g: D.g, off: 0 };
      for (const x of args) {
        if (/^[+-]\d+f$/.test(x)) c.off = parseInt(x, 10) / 30;
        else if (/^\d*\.?\d+$/.test(x) && D.dur) c.dur = Number(x);
        else if (/^@\d+$/.test(x) && D.hz) c.hz = Number(x.slice(1));
        else if (/^x\d+$/.test(x) && name === "ticks") c.n = Number(x.slice(1));
        else if (/^(in|out)$/.test(x) && name === "pour") c.dir = x;
        else if (/^(loud|soft)$/.test(x)) c.g = Math.round(D.g * (x === "loud" ? 1.5 : 0.6) * 1000) / 1000;
        else errors.push(`${id}: "${x}" means nothing after "${name}"`);
      }
      c.at = Math.max(0, r2(t + c.off - (D.pre === "dur" ? c.dur : D.pre || 0)));
      cues.push(c);
    }
  }
  return { cues, silences, errors };
}

const call = (c) => {
  const D = SOUNDS[c.name], a = [c.at];
  if (c.name === "ping") return `S.ping(${[c.at, ...(c.hz || c.g !== D.g ? [c.hz || D.hz, 0.09, c.g] : [])].join(", ")});`;
  if (D.dur) a.push(c.dur);
  if (c.name === "ticks") a.push(c.n || 6);
  if (c.g !== D.g || c.hz || c.dir) a.push(c.g);
  if (c.hz) a.push(c.hz);
  if (c.dir) a.push(JSON.stringify(c.dir));
  return `S.${c.name}(${a.join(", ")});`;
};
const cueText = ({ cues, silences }) => `// The reel's sound effects, made from direction.md's sfx block. Times are reel seconds, on the frame of contact or click.
// Edit here, then: node $S/sfx.mjs $P   (sounds: node $S/sfx.mjs --list). After the time: seconds for a sound with a length,
// then level, then pitch in Hz: S.pop(at, level, hz) · S.whoosh(at, dur, level) · S.ticks(at, dur, count, level) ·
// S.ping(at, hz, ring in seconds, level).
module.exports = (S) => {
${[...silences.map((q) => `  S.silence(${q.from}, ${q.to});  // music out${q.ids.length ? `, ${q.ids.join("-")}` : ""}`), ...cues.map((c) => `  ${call(c)}  // ${c.id}`)].join("\n")}
};
`;

// hits with a sound that were built differently (logged in direction-deviations.md) or whose scene code has no such time:
// [{ id, t, code: [times near it] }]
function drift(dir, list) {
  const sd = path.join(dir, "scripts/scenes"), out = [];
  if (!fs.existsSync(sd)) return out;
  const code = new Map();
  for (const fn of fs.readdirSync(sd).filter((x) => x.endsWith(".cjs"))) {
    const src = fs.readFileSync(path.join(sd, fn), "utf8"), K = {};
    for (const m of src.matchAll(/\b([A-Za-z_]\w*)\s*=\s*(\d+\.?\d*)\s*[,;]/g)) K[m[1]] = m[2];
    let ids = [];
    for (const line of src.split(/\r?\n/)) {
      const cut = line.indexOf("//"), body = cut < 0 ? line : line.slice(0, cut), tags = cut < 0 ? null : line.slice(cut).match(/\bH\d{2,3}\b/g);
      const own = body.trim() ? tags || ids : [];
      if (tags) { ids = tags; for (const id of tags) if (!code.has(id)) code.set(id, []); }
      const nums = body.replace(/\b[A-Za-z_]\w*\b/g, (w) => K[w] ?? w).match(/(?<![\w.])\d+(\.\d+)?(?![\w.])/g) || [];
      for (const id of own) code.get(id)?.push(...nums.map(Number));
    }
  }
  const df = path.join(dir, "direction-deviations.md");
  const logged = new Set((fs.existsSync(df) ? fs.readFileSync(df, "utf8") : "").split(/\r?\n/).flatMap((l) => l.split("—")[0].match(/\bH\d{2,3}\b/g) || []));
  for (const [id, t] of list) {
    const near = [...new Set(code.get(id) || [])].filter((x) => Math.abs(x - t) < 0.8);
    if (logged.has(id) || (near.length && !near.some((x) => Math.abs(x - t) <= 0.034))) out.push({ id, t, code: near.sort((a, b) => a - b) });
  }
  return out;
}

// the sounds, mixed into one mono track
function kit(total) {
  const mix = new Float32Array(Math.ceil(total * SR)), log = [], silences = [];
  let seed = 11, lift = 1.78;   // small effects and whooshes sit 5 dB up; own() = a big hit, at its own level
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = () => rnd() * 2 - 1;
  // put fn(t, u) at `at` for `dur` seconds (u = 0..1 through it), with 2 ms edges so nothing clicks by accident
  const put = (at, dur, gain, fn) => {
    const n = Math.round(dur * SR), i0 = Math.round(at * SR);
    for (let i = 0; i < n && i0 + i < mix.length; i++) mix[i0 + i] += fn(i / SR, i / n) * gain * Math.min(1, i / 96, (n - i) / 96) * lift;
  };
  // band-passed noise whose centre moves (a state-variable filter)
  const band = (freq, q = 2) => {
    let lo = 0, bp = 0;
    return (t, u) => {
      const f = 2 * Math.sin((Math.PI * Math.min(freq(u), 9000)) / SR);
      lo += f * bp;
      bp += f * (noise() - lo - bp / q);
      return bp / Math.sqrt(q);
    };
  };
  const tone = (freq) => { let p = 0; return (t, u) => Math.sin((p += (TAU * freq(u)) / SR)); };   // a moving pitch

  const S = {};
  S.own = (fn) => { const was = lift; lift = 1; fn(); lift = was; };
  S.ping = (at, f = 1568, decay = 0.09, g = 0.15) => put(at, decay * 5, g, (t) => Math.exp(-t / decay) * (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.76 * t) * Math.exp((-t * 2) / decay)));
  S.glassTick = (at, g = 0.2) => { S.ping(at, 2350, 0.045, g); S.ping(at, 3870, 0.02, g * 0.5); };
  S.click = (at, g = 0.3) => { const n = band(() => 3200, 1.5); put(at, 0.025, g, (t, u) => n(t, u) * Math.exp(-t / 0.004)); put(at, 0.03, g * 0.7, (t) => Math.sin(TAU * 1500 * t) * Math.exp(-t / 0.006)); };
  S.pop = (at, g = 0.2, f = 520) => { const s = tone((u) => f * (1 + 0.9 * u)); put(at, 0.09, g, (t, u) => s(t, u) * Math.exp(-t / 0.03)); };
  S.whoosh = (at, dur, g = 0.25, a = 500, b = 3200) => { const n = band((u) => a + (b - a) * Math.sin(Math.PI * u * 0.75), 1.4); put(at, dur, g, (t, u) => n(t, u) * Math.sin(Math.PI * Math.pow(u, 0.7)) ** 2); };
  S.inhale = (at, dur, g = 0.14) => { const n = band((u) => 300 + 900 * u * u, 3), s = tone((u) => 110 + 130 * u * u); put(at, dur, g, (t, u) => (n(t, u) + 0.5 * s(t, u)) * u * u); };
  S.pour = (at, dur, g = 0.34, dir = "out") => {
    const k = (u) => (dir === "out" ? 1 - (1 - u) ** 2.2 : u ** 1.9);
    const n = band((u) => 260 + 2100 * k(u), 5), s = tone((u) => 90 + 420 * k(u));
    const env = (u) => (dir === "out" ? Math.min(1, u * 14) * (1 - u) ** 0.8 : u ** 1.3 * Math.min(1, (1 - u) * 8));
    put(at, dur, g, (t, u) => (n(t, u) + 0.35 * s(t, u) * (1 + 0.4 * Math.sin(TAU * 27 * t))) * env(u));
  };
  S.thud = (at, g = 0.45) => S.own(() => { const s = tone((u) => 130 - 70 * u), n = band(() => 700, 0.8); put(at, 0.22, g, (t, u) => s(t, u) * Math.exp(-t / 0.055) + 0.25 * n(t, u) * Math.exp(-t / 0.015)); });
  S.chime = (at, g = 0.12) => [880, 1318.5, 1760].forEach((f, i) => S.ping(at + i * 0.045, f, 0.16, g * (1 - i * 0.2)));
  S.rattle = (at, dur, g = 0.3) => {   // a glassy buzz at 15 Hz (a new offset every other frame), harder and harder
    const n = band(() => 2600, 6), s = tone((u) => 160 + 90 * u);
    put(at, dur, g, (t, u) => (n(t, u) + 0.45 * s(t, u)) * (0.12 + 0.88 * u * u) * Math.abs(Math.sin(Math.PI * 15 * t)) ** 3);
  };
  S.shatter = (at, g = 0.8) => S.own(() => {
    const hi = band(() => 5200, 0.9), mid = band(() => 1900, 1);
    put(at, 0.35, g, (t, u) => (hi(t, u) + 0.7 * mid(t, u)) * Math.exp(-t / 0.06));
    S.thud(at, g * 0.55);
    for (let i = 0; i < 46; i++) { const d = rnd() ** 1.7 * 0.55; S.ping(at + d, 2000 + rnd() * 5200, 0.012 + rnd() * 0.05, g * 0.2 * (1 - d)); }
  });
  S.tick = (at, g = 0.2, f = 1900) => { const n = band(() => f * 1.6, 1.2); put(at, 0.03, g, (t, u) => n(t, u) * Math.exp(-t / 0.004)); put(at, 0.05, g * 0.8, (t) => Math.sin(TAU * f * t) * Math.exp(-t / 0.009)); };
  S.ticks = (at, dur, n = 6, g = 0.18) => { for (let i = 0; i < n; i++) S.tick(at + (dur * i) / Math.max(1, n - 1), g, 1500 * 2 ** (i / Math.max(1, n - 1))); };
  S.clunk = (at, g = 0.3, f = 210) => { S.click(at, g * 0.8); const s = tone((u) => f * (1 - 0.3 * u)); put(at + 0.018, 0.13, g, (t, u) => s(t, u) * Math.exp(-t / 0.032)); };
  S.snap = (at, g = 0.35) => { const n = band(() => 2100, 1.1); put(at, 0.06, g, (t, u) => n(t, u) * Math.exp(-t / 0.009)); put(at, 0.08, g * 0.6, (t) => Math.sin(TAU * 740 * t) * Math.exp(-t / 0.014)); };
  S.rise = (at, g = 0.16) => { S.ping(at, 1175, 0.07, g); S.ping(at + 0.1, 1760, 0.12, g); };
  S.metal = (at, g = 0.4) => S.own(() => { S.thud(at, g); [212, 377, 611, 893].forEach((f, i) => put(at, 0.5, g * 0.22, (t) => Math.sin(TAU * f * t) * Math.exp(-t / (0.13 - i * 0.022)))); });
  // log what the cue list itself calls (not a sound made of others)
  let deep = 0;
  for (const name of Object.keys(SOUNDS)) { const fn = S[name]; S[name] = (at, ...a) => { if (!deep) log.push({ name, at, dur: SOUNDS[name].dur ? a[0] : 0.2 }); deep++; fn(at, ...a); deep--; }; }
  S.silence = (from, to) => silences.push({ from, to });
  return { S, mix, log, silences };
}

// the voice's loudness by sample index at SR (16-bit PCM wav)
function voiceOf(file) {
  const v = fs.readFileSync(file), fmt = v.indexOf("fmt ") + 8, ch = v.readUInt16LE(fmt + 2), rate = v.readUInt32LE(fmt + 4), at = v.indexOf("data") + 8;
  return (i) => { const o = at + Math.floor((i * rate) / SR) * ch * 2; return o + 1 < v.length ? Math.abs(v.readInt16LE(o)) / 32768 : 0; };
}

// one fixed gain (a sound is as loud in every reel, whatever else plays), a soft ceiling at -8 dBFS, and a dip wherever
// voice + effects would pass -1.2 dB
function master(mix, voice) {
  const k = 0.4, KNEE = 0.28, TOP = 0.398, W = 240, gain = new Float32Array(mix.length).fill(1);
  const out = mix.map((v) => { const a = Math.abs(v * k); return Math.sign(v) * (a > KNEE ? KNEE + (TOP - KNEE) * Math.tanh((a - KNEE) / (TOP - KNEE)) : a); });
  for (let i = 0; i < out.length; i++) {
    const room = 0.87 - voice(i), s = Math.abs(out[i]);
    if (s > room) { const g = Math.max(0, room) / s; for (let j = Math.max(0, i - W); j < Math.min(out.length, i + W); j++) gain[j] = Math.min(gain[j], g + (1 - g) * Math.abs(j - i) / W); }
  }
  gain.forEach((g, i) => { out[i] *= g; });
  return out;
}

export const cueFile = (dir) => path.join(dir, "script/sfx.cjs");
const db = (v) => Math.round(20 * Math.log10(Math.max(v, 1e-5)));

// writes assets/audio/sfx.wav from the project's cue list (if it has one) and returns every audio line under the voice:
// the effects, and the music clips with the cue list's silences cut out
export function buildAudio(dir, T) {
  const tags = [], log = [], quiet = [];
  if (fs.existsSync(cueFile(dir))) {
    const K = kit(T.total);
    createRequire(import.meta.url)(cueFile(dir))(K.S);
    for (const c of K.log) if (!(c.at >= 0 && c.at < T.total)) fail(`script/sfx.cjs: S.${c.name}(${c.at}) is outside the reel (0-${T.total} s)`);
    for (const q of K.silences) if (!(q.to > q.from)) fail(`script/sfx.cjs: S.silence(${q.from}, ${q.to}): the end must come after the start`);
    if (K.mix.some(Number.isNaN)) fail("script/sfx.cjs: an argument is missing or not a number");
    quiet.push(...K.silences);
    if (K.log.length) {
      const out = master(K.mix, voiceOf(need(path.join(dir, T.voice.file), "the voice track")));
      for (const c of K.log) { let p = 0; for (let i = Math.round(c.at * SR), e = i + c.dur * SR; i < e && i < out.length; i++) p = Math.max(p, Math.abs(out[i])); log.push({ ...c, db: db(p) }); }
      const wav = Buffer.alloc(44 + out.length * 2);
      wav.write("RIFF", 0); wav.writeUInt32LE(36 + out.length * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16);
      wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28);
      wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(out.length * 2, 40);
      out.forEach((v, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
      fs.writeFileSync(path.join(dir, "assets/audio/sfx.wav"), wav);
      tags.push(`      <audio id="el-sfx" src="assets/audio/sfx.wav" data-start="0" data-duration="${T.total}" data-track-index="14" data-volume="1"></audio>`);
    }
  }
  let clips = T.music.map((m) => ({ ...m }));
  for (const q of quiet) clips = clips.flatMap((m) => {
    const end = r2(m.start + m.dur), a = Math.max(m.start, q.from), b = Math.min(end, q.to);
    if (b <= a) return [m];
    return [{ ...m, dur: r2(a - m.start) }, { ...m, start: b, dur: r2(end - b), mediaStart: r2(m.mediaStart + b - m.start) }].filter((x) => x.dur > 0.05);
  });
  clips.forEach((m, i) => tags.push(`      <audio id="el-bgm-${String.fromCharCode(97 + i)}" src="${T.bed.src}" data-start="${m.start}" data-duration="${m.dur}" data-track-index="12" data-volume="${T.bed.volume}" data-fade-in="${CFG.music.fadeIn}" data-media-start="${m.mediaStart}"></audio>`));
  return { tags: tags.join("\n"), log, quiet, clips: clips.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--list")) {
    console.log(Object.entries(SOUNDS).map(([k, v]) => `${k.padEnd(10)} ${v.for}${v.dur ? ` (${v.dur} s)` : ""}${v.hz ? ` (@${v.hz})` : ""}`).join("\n") + `\n\n${SYNTAX}`);
    process.exit(0);
  }
  const dir = path.resolve(projectDir(process.argv[2])), file = need(path.join(dir, "index.html"), "run assemble.mjs first");
  const T = rd(need(path.join(dir, "script/timing.json"), "run timing.mjs first"));
  const own = path.join(dir, "scripts/sfx.mjs");
  if (fs.existsSync(own) && !fs.existsSync(cueFile(dir))) fail("this reel has its own scripts/sfx.mjs: run that one");
  if (!fs.existsSync(cueFile(dir)) || process.argv.includes("--redo")) {
    const brief = ["direction.md", "script/direction.md", "storyboard/direction.md"].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
    const md = brief ? fs.readFileSync(brief, "utf8") : "", hits = [...((md.replace(/\r\n/g, "\n").match(/```hits\n([\s\S]*?)```/) || [])[1] || "").matchAll(/^\|?\s*(H\d{2,3})\s*\|\s*([\d.]+)/gim)].map((m) => ({ id: m[1].toUpperCase(), t: Number(m[2]) }));
    const C = parseCues(md, hits);
    if (!C) fail(`direction.md has no \`\`\`sfx block. Add one under "## Sound bed", then run this again:\n${SYNTAX}\nsounds: ${Object.keys(SOUNDS).join(" ")}`);
    if (C.errors.length) fail(`the sfx block in direction.md:\n  ${C.errors.join("\n  ")}`);
    fs.writeFileSync(cueFile(dir), cueText(C));
    ok(`script/sfx.cjs made from direction.md: ${C.cues.length} sounds, ${C.silences.length} silence(s)`);
    const used = new Map([...C.cues.map((c) => c.id), ...C.silences.flatMap((q) => q.ids)].map((id) => [id, hits.find((h) => h.id === id).t]));
    const D = drift(dir, used);
    if (D.length) { warn("built differently from the direction, or at another time: correct these cues in script/sfx.cjs in one edit, then run this again"); for (const d of D) console.log(`    ${d.id} planned ${d.t}; times in its scene code: ${d.code.join(" ") || "none, see direction-deviations.md"}`); }
  }
  const A = buildAudio(dir, T);
  // Studio adds attributes of its own to the tags, so match on the id alone
  const html = fs.readFileSync(file, "utf8").replace(/[ \t]*<audio\b[^>]*\bid="el-(sfx|bgm-[a-z])"[^>]*>\s*<\/audio>[ \t]*\r?\n?/g, "").replace(/<audio\b[^>]*\bid="el-voice"[^>]*>\s*<\/audio>/, (m) => `${m}\n${A.tags}`);
  if (!html.includes(A.tags)) fail("index.html has no voice track to put the sound beside: run assemble.mjs");
  fs.writeFileSync(file, html);
  ok(`${A.log.length} sounds in index.html; music out: ${A.quiet.map((q) => `${q.from}-${q.to}`).join(", ") || "never"}`);
  console.log(`  peaks in dBFS: ${A.log.map((c) => `${r2(c.at)} ${c.name} ${c.db}`).join(" · ")}`);
  const faint = A.log.filter((c) => c.db < -28);
  if (faint.length) warn(`too soft to hear on a phone: ${faint.map((c) => `${c.name} at ${r2(c.at)}`).join(", ")}`);
}
