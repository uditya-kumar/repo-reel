module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;
  const grains = B.tag(SB.grains, "rect", "g");
  const slices = B.tag(SB.slices(7, 64, 830, 10), "svg", "s");
  const html =
    Y("win", B.one(SB.win(), "div", "wi")) +
    Y("mon",
      Y("mOn", SB.monitor(SB.recScreen)) +
      Y("mLine", SB.monitor(SB.scanLine, { off: 1 }), { hidden: true }) +
      Y("mDark", SB.monitor("", { off: 1 }), { hidden: true }), { hidden: true }) +
    Y("sl", slices) +
    Y("s8", B.one(SB.pic(974, 830, 40, 472, "opacity:.8", "0 0 46 540"), "svg", "s8i"), { hidden: true }) +
    Y("crack", SB.svg(`<path d="M974 1000l18 30-10 24 20 34M1014 940l-22 36 8 30" fill="none" stroke="#fff" stroke-width="4"/>`), { hidden: true }) +
    Y("grains", grains, { hidden: true }) +
    Y("full", SB.pic(120, 420, 840, 472), { hidden: true }) +
    Y("cap", SB.capFrame(64, 392, 952, 528), { hidden: true }) +
    Y("play", SB.playUi, { hidden: true }) +
    Y("file", SB.fileName, { hidden: true });

  // H14: pull-out, the window turns out to be on the monitor's screen
  B.set("wi", { transformOrigin: "0 0" });
  B.ft("wi", { x: 0, y: 0, scaleX: 1, scaleY: 1 }, { x: 96, y: -166, scaleX: 772 / 964, scaleY: 434 / 764 }, 5.1, 0.36, "power2.inOut");
  B.set("mon", { transformOrigin: "540px 451px" }).on("mon", 5.1).ft("mon", { scale: 1.25, y: 331, opacity: 0 }, { scale: 1, y: 0, opacity: 1 }, 5.1, 0.36, "power2.inOut");
  B.ft("win", { opacity: 1 }, { opacity: 0 }, 5.3, 0.18, "none");
  // H15: seven finished pieces slide out under the monitor (five standing at 5.95)
  [5.55, 5.68, 5.81, 5.87, 5.93, 6.08, 6.2].forEach((land, i) => {
    B.set(`s${i}`, { autoAlpha: 0, y: -90 }).on(`s${i}`, land - 0.11);
    B.ft(`s${i}`, { y: -90, opacity: 0 }, { y: 0, opacity: 1 }, land - 0.11, 0.11, "power2.out");
    // H18: dim, then hold
    B.ft(`s${i}`, { opacity: 1 }, { opacity: 0.8 }, 6.32, 0.07, "none").ft(`s${i}`, { opacity: 0.8 }, { opacity: 0.45 }, 6.55, 0.3, "none");
    // H19: they light left to right and rise to the centre
    B.ft(`s${i}`, { x: 0, y: 0, opacity: 0.45 }, { x: 26, y: -410, opacity: 1 }, 8.04 + i * 0.008, 0.2);
    // H20: gaps close, seams vanish
    B.ft(`s${i}`, { x: 26 }, { x: 56 - 10 * i }, 8.48, 0.18);
    B.at(`s${i}`, { boxShadow: "none" }, 8.64);
  });
  // H16: the PC crashes
  B.off("mOn", 6.32).on("mLine", 6.32).off("mLine", 6.5).on("mDark", 6.5);
  B.on("s8", 6.32);
  // H17: the last piece cracks and falls away in grains
  B.on("crack", 6.74).off("s8", 6.85).off("crack", 6.87).on("grains", 6.85);
  for (let i = 0; i < 26; i++) {
    const y = 900 + i * 15, dy = -Math.max(0, y - 900) * 0.25 - 20;
    B.ft(`g${i}`, { y: dy }, { y: 0 }, 6.85, 0.1, "power1.in");
    B.ft(`g${i}`, { y: 0, opacity: 1 }, { y: 620 + (i % 5) * 40, opacity: 0 }, 6.97 + (25 - i) * 0.004, 0.34, "power1.in");
  }
  // H19: the monitor drops back
  B.set("mDark", { transformOrigin: "540px 451px" }).ft("mDark", { y: 0, filter: "blur(0px)", opacity: 1 }, { y: 120, filter: "blur(8px)", opacity: 0.3 }, 8.04, 0.22);
  B.on("cap", 8.16).ft("cap", { opacity: 0 }, { opacity: 1 }, 8.16, 0.11);
  B.morph("cap", SB.capFrame(64, 392, 952, 528), SB.capFrame(120, 420, 840, 472), 8.48, 0.18); // H20
  B.ft("mDark", { opacity: 0.3 }, { opacity: 0 }, 8.48, 0.18, "none");
  B.on("full", 8.66).off("sl", 8.66);
  // H21: it plays, with its real file name
  B.on("play", 8.82).ft("play", { opacity: 0 }, { opacity: 1 }, 8.82, 0.1);
  B.on("file", 8.76).ft("file", { y: 24, opacity: 0 }, { y: 0, opacity: 1 }, 8.76, 0.18);
  return B.done(html);
};
