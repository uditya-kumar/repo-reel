module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;
  const head = SB.headline(0.8).replace('<span style="opacity:', `<span id="${B.p}-x70" style="opacity:`);
  const slab = B.tag(SB.slab({ mark: 0.35 }), "div", "sl");   // sl0 the plate, sl1 the mark
  const cells = B.tag(SB.cells(4), "div", "c");
  let grid = "";
  for (let c = 1; c < 10; c++) grid += `<path class="gv" d="M${90 + c * 90} 500V1130" pathLength="1"/>`;
  for (let r = 1; r < 7; r++) grid += `<path class="gh" d="M90 ${500 + r * 90}h900" pathLength="1"/>`;
  const html =
    Y("slabL", slab) +
    Y("grid", SB.svg(`<g fill="none" stroke="#0b0c0e" stroke-width="4" stroke-dasharray="1" stroke-dashoffset="1">${grid}</g>`)) +
    Y("cells", cells, { hidden: true }) +
    Y("mk", SB.obsMark(540, 815, 380, 0.9), { hidden: true }) +
    Y("slabLab", SB.obsSize, { hidden: true }) +
    Y("tile", SB.tile(521, 751, 128), { hidden: true }) +
    Y("cap", SB.capFrame(90, 500, 900, 630), { hidden: true }) +
    Y("head", head) +
    Y("dust", SB.dust(540, 1140, 900), { hidden: true }) +
    Y("win", B.one(SB.win(), "div", "wi"), { hidden: true }) +
    Y("ghost", SB.ghost, { hidden: true }) +
    Y("sz", SB.sizeTag, { hidden: true });

  B.ft("head", { y: 24 }, { y: 0 }, 0, 0.12); // H01
  // H02: falling at frame 0, contact f4, squash, kick, dust
  B.set("slabL", { y: -30, transformOrigin: "540px 1130px" });
  B.ft("slabL", { y: -30 }, { y: 0 }, 0, 0.12, "power1.in");
  B.ft("slabL", { scaleY: 0.98 }, { scaleY: 1.004 }, 0.133, 0.2).ft("slabL", { scaleY: 1.004 }, { scaleY: 1 }, 0.333, 0.4, "power1.inOut");
  B.ft("head", { y: 0 }, { y: 5 }, 0.133, 0.04, "none").ft("head", { y: 5 }, { y: 0 }, 0.18, 0.12);
  B.on("dust", 0.12).set("dust", { transformOrigin: "540px 1140px" }).ft("dust", { scale: 1, y: 0, opacity: 1 }, { scale: 1.14, y: -20, opacity: 0 }, 0.25, 0.55, "power1.out");
  B.ft("sl1", { opacity: 0.35 }, { opacity: 0.9 }, 0.24, 0.17); // H03
  B.on("slabLab", 0.88).ft("slabLab", { y: 18, opacity: 0 }, { y: 0, opacity: 1 }, 0.88, 0.2); // H04
  B.ft(".gv", { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 } }, 1.52, 0.12, "power1.inOut"); // H05
  B.ft(".gh", { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 } }, 1.62, 0.12, "power1.inOut");
  // H06: one sheet becomes 70 cells that part
  B.off("slabL", 1.76).off("grid", 1.76).on("cells", 1.76);
  B.ft("cells > div", { scale: 90 / 86 }, { scale: 1 }, 1.76, 0.13);
  B.ft("x70", { opacity: 0.8 }, { opacity: 1 }, 1.76, 0.07);
  B.on("cap", 2.24).ft("cap", { opacity: 0 }, { opacity: 1 }, 2.24, 0.13); // H07
  // H08: the frame snaps to one cell; it was Obs Lite; the other 69 let go
  B.morph("cap", SB.capFrame(90, 500, 900, 630), SB.capFrame(521, 751, 128, 128), 2.62, 0.18);
  B.ft("cap", { filter: "brightness(1)" }, { filter: "brightness(1.4)" }, 2.8, 0.06).ft("cap", { filter: "brightness(1.4)" }, { filter: "brightness(1)" }, 2.86, 0.07);
  B.off("slabLab", 1.8); // the 588 MB label leaves with the sheet
  B.on("tile", 1.8).set("tile", { transformOrigin: "585px 815px" }).ft("tile", { scaleX: 0.05 }, { scaleX: 1 }, 1.8, 0.1);
  // the other 69 blow apart: straight out from the kept cell in every direction, no flash
  for (let c = 0; c < 70; c++) {
    if (c === 35) { B.off(`c${c}`, 1.8); continue; }
    const dx = 92 + (c % 10) * 90 + 43 - 585, dy = 502 + Math.floor(c / 10) * 90 + 43 - 815;
    const a = Math.atan2(dy, dx) + (((c * 37) % 17) - 8) * 0.035, r = 1500 + ((c * 53) % 11) * 70;
    B.ft(`c${c}`, { x: 0, y: 0, rotation: 0, scale: 1 }, { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r), rotation: ((c * 71) % 360) - 180, scale: 0.8 + ((c * 29) % 7) * 0.1 }, 1.8, 0.95 + ((c * 13) % 5) * 0.05, "power1.out"); // H06: blows apart on "70"
    B.off(`c${c}`, 2.9);
  }
  // H09
  B.on("sz", 3.04).set("sz", { x: 611, y: -404 }).ft("sz", { scale: 0.7 }, { scale: 1 }, 3.04, 0.2, "back.out(1.6)");
  B.ft("sz", { y: -404 }, { y: 0 }, 3.3, 0.12, "power2.in").ft("sz", { x: 611 }, { x: 0 }, 3.42, 0.2, "power2.out"); // drops below the window first, then slides left
  // H10: the tile's rect opens into the real app window; the headline leaves
  B.ft("head", { y: 0, opacity: 1 }, { y: -90, opacity: 0 }, 3.3, 0.17, "power2.in");
  B.on("win", 3.36).off("tile", 3.42).off("cap", 3.36);
  B.set("wi", { transformOrigin: "0 0" }).ft("wi", { x: 463, y: 351, scaleX: 128 / 964, scaleY: 128 / 764 }, { x: 0, y: 0, scaleX: 1, scaleY: 1 }, 3.36, 0.24);
  B.ft("sz", { opacity: 1 }, { opacity: 0 }, 3.74, 0.1, "none");
  // H11, H12, H13: the OBS layout ghost
  B.ft("wi", { filter: "brightness(1)" }, { filter: "brightness(0.62)" }, 3.84, 0.2);
  B.on("ghost", 3.84).ft("ghost", { opacity: 0 }, { opacity: 1 }, 3.84, 0.3, "none"); // H11 H12: fade in place
  B.ft("ghost", { filter: "brightness(1)" }, { filter: "brightness(1.6)" }, 4.29, 0.07).ft("ghost", { filter: "brightness(1.6)" }, { filter: "brightness(1)" }, 4.36, 0.1);
  B.ft("ghost", { opacity: 1 }, { opacity: 0 }, 4.72, 0.17, "power2.in").ft("wi", { filter: "brightness(0.62)" }, { filter: "brightness(1)" }, 4.72, 0.17); // H13
  B.set("win", { transformOrigin: "540px 782px" }).ft("win", { scale: 1 }, { scale: 0.975 }, 4.9, 0.2, "power1.in");
  return B.done(html);
};
