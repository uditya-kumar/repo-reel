module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;
  const G = (id, inner) => `<g id="${B.p}-${id}" style="visibility:hidden">${inner}</g>`;
  let grey = "", blue = "";
  for (let i = 0; i < 12; i++) grey += G(`a${i}`, SB.plate(320, 1064 - i * 56, 0));
  for (let i = 0; i < 5; i++) blue += G(`b${i}`, SB.plate(760, 1064 - i * 56, 1));
  const gap = B.one(SB.gapMark, "path", "gm").replace("<path ", `<path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" `);
  const html =
    Y("h", SB.memHead, { hidden: true }) +
    Y("grey", Y("base1", SB.base(320), { hidden: true }) + SB.svg(grey) + Y("n4", B.one(SB.n477, "div", "num"), { hidden: true })) +
    Y("base2", SB.base(760, 1), { hidden: true }) +
    Y("blue", SB.svg(blue)) +
    Y("half", SB.half, { hidden: true }) +
    Y("n1", SB.n198, { hidden: true }) +
    Y("gap", gap, { hidden: true }) +
    Y("d1", SB.dust(320, 1186, 330), { hidden: true }) + Y("d2", SB.dust(760, 836, 320), { hidden: true }) +
    Y("tile", SB.tile(320, 340, 440));

  // H28: the tile lies down as the right-hand base
  B.set("tile", { transformOrigin: "540px 560px", transformPerspective: 1400 });
  B.ft("tile", { x: 0, y: 0, rotationX: 0, scale: 1 }, { x: 220, y: 596, rotationX: 78, scale: 340 / 440 }, 12.62, 0.36, "power2.inOut");
  B.on("base2", 12.9).ft("base2", { opacity: 0 }, { opacity: 1 }, 12.9, 0.1, "none").ft("tile", { opacity: 1 }, { opacity: 0 }, 12.92, 0.12, "none");
  B.on("base1", 12.7).ft("base1", { y: 160, opacity: 0 }, { y: 0, opacity: 1 }, 12.7, 0.26);
  B.on("h", 12.88).ft("h", { y: 16, opacity: 0 }, { y: 0, opacity: 1 }, 12.88, 0.2); // H29
  // H30: twelve grey plates, faster and faster; 7 down and 2 in the air at 13.40, the last on "it"
  [13.15, 13.21, 13.26, 13.3, 13.33, 13.36, 13.39, 13.438, 13.475, 13.55, 13.62, 13.68].forEach((land, i) => {
    const d = i < 9 ? 0.2 : 0.13;
    B.on(`a${i}`, land - d).ft(`a${i}`, { y: -240 }, { y: 0 }, land - d, d, "power1.in");
  });
  B.on("d1", 13.34).ft("d1", { opacity: 1, y: 0 }, { opacity: 0, y: -26 }, 13.55, 0.35, "power1.out");
  B.on("n4", 13.46).count("num", 40, 477, 13.46, 0.22, " MB");
  // H31, H33: blue plates march slowly, the fifth lands under the line
  [13.76, 13.9, 14.02, 14.14, 14.42].forEach((land, i) => B.on(`b${i}`, land - 0.14).ft(`b${i}`, { y: -240 }, { y: 0 }, land - 0.14, 0.14, "power1.in"));
  B.on("half", 14.02).ft("half", { clipPath: "inset(0px 960px 0px 0px)" }, { clipPath: "inset(0px 0px 0px 0px)" }, 14.02, 0.17, "power2.out"); // H32
  B.on("n1", 14.4).set("n1", { transformOrigin: "780px 680px" }).ft("n1", { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1 }, 14.4, 0.13);
  B.on("d2", 14.42).ft("d2", { opacity: 1, y: 0 }, { opacity: 0, y: -24 }, 14.62, 0.35, "power1.out");
  B.ft("blue", { y: 0 }, { y: 2 }, 14.42, 0.04, "none").ft("blue", { y: 2 }, { y: 0 }, 14.47, 0.1);
  B.ft("gm", { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 } }, 14.8, 0.2, "power2.out"); // H34
  B.ft("grey", { opacity: 1, filter: "blur(0px)" }, { opacity: 0.45, filter: "blur(6px)" }, 15.28, 0.15); // H35
  return B.done(html);
};
