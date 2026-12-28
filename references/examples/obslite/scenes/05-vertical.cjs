module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;
  // the memory scene's last frame, without its blue plates, leaves as one
  const old = SB.memHead + SB.obsDim + SB.base(760, 1) + SB.stack(760, 5, 1) + SB.half + SB.n198 + SB.gapMark;
  const rows = B.tag(SB.menu("hover"), "div", "m");
  const press = SB.menu("press");
  const html =
    Y("old", old) +
    Y("menu", rows, { hidden: true }) +
    Y("press", press, { hidden: true }) +
    Y("full", SB.pic(58, 270, 964, 542), { hidden: true }) +
    Y("sideL", SB.sideL, { hidden: true }) +
    Y("sideR", SB.sideR, { hidden: true }) +
    Y("mid", B.one(SB.pic(387.5, 270, 305, 542), "svg", "midi"), { hidden: true }) +
    Y("cap", SB.capFrame(58, 270, 964, 542), { hidden: true }) +
    Y("nine", SB.nineLabel, { hidden: true }) +
    Y("phone", SB.phone(270), { hidden: true }) +
    Y("ui", SB.phoneUi(270).replace("data-sheen", `id="${B.p}-sheen"`), { hidden: true }) +
    Y("cur", SB.cursor(560, 1236), { hidden: true });

  // H36: the whole memory chart whips off; the preview and its source dropdown come in together
  B.ft("old", { x: 0, filter: "blur(0px)" }, { x: -1100, filter: "blur(14px)" }, 16.0, 0.13, "power3.in").off("old", 16.14);
  B.on("menu", 16.1).ft("menu", { y: -40, clipPath: "inset(850px 0px 1070px 0px)" }, { y: 0, clipPath: "inset(850px 0px 630px 0px)" }, 16.1, 0.28);
  B.on("full", 16.1).on("cap", 16.1);
  B.ft("full", { y: -860 }, { y: 0 }, 16.1, 0.27).ft("cap", { y: -860 }, { y: 0 }, 16.1, 0.27);
  // H37, H38: cursor to the last row, then click
  B.on("cur", 16.22).ft("cur", { x: 360, y: 200 }, { x: 0, y: 0 }, 16.22, 0.3, "power2.inOut"); // H37
  B.off("menu", 16.72).on("press", 16.72); // H38
  B.set("cur", { transformOrigin: "560px 1236px" }).ft("cur", { scale: 0.84 }, { scale: 1 }, 16.72, 0.13);
  B.ft("press", { y: 0, opacity: 1, clipPath: "inset(850px 0px 630px 0px)" }, { y: 60, opacity: 0, clipPath: "inset(850px 0px 1010px 0px)" }, 16.9, 0.17, "power2.in");
  B.ft("cur", { opacity: 1, x: 0 }, { opacity: 0, x: 120 }, 16.92, 0.14, "power2.in");
  // H39: the frame snaps to 9:16; the sides break off and fall
  B.morph("cap", SB.capFrame(58, 270, 964, 542), SB.capFrame(387.5, 270, 305, 542), 17.08, 0.18);
  B.off("full", 17.2).on("mid", 17.2).on("sideL", 17.2).on("sideR", 17.2);
  B.ft("sideL", { x: 38, y: -150 }, { x: 0, y: 0 }, 17.2, 0.15, "power1.in").ft("sideR", { x: -43, y: -170 }, { x: 0, y: 0 }, 17.2, 0.15, "power1.in");
  B.ft("sideL", { x: 0, y: 0, rotation: 0 }, { x: -120, y: 1500, rotation: -8 }, 17.37, 0.45, "power1.in").ft("sideR", { x: 0, y: 0, rotation: 0 }, { x: 120, y: 1500, rotation: 8 }, 17.39, 0.45, "power1.in");
  B.off("sideL", 17.85).off("sideR", 17.85);
  B.ft("cap", { filter: "brightness(1)" }, { filter: "brightness(1.4)" }, 17.26, 0.06).ft("cap", { filter: "brightness(1.4)" }, { filter: "brightness(1)" }, 17.32, 0.07);
  // H40: the slice comes forward
  B.set("midi", { transformOrigin: "0 0" }).ft("midi", { x: 0, y: 0, scale: 1 }, { x: -287.5, y: -50, scaleX: 540 / 305, scaleY: 960 / 542 }, 17.66, 0.27, "power3.inOut");
  B.morph("cap", SB.capFrame(387.5, 270, 305, 542), SB.capFrame(100, 220, 540, 960), 17.66, 0.27, "power3.inOut");
  B.on("nine", 17.74).ft("nine", { x: 60, opacity: 0 }, { x: 0, opacity: 1 }, 17.74, 0.18);
  // H41: the phone closes round the picture and both glide to the centre
  B.off("cap", 18.08).ft("midi", { x: -287.5 }, { x: -117.5 }, 18.08, 0.3, "power3.inOut");
  B.ft("nine", { x: 0, opacity: 1 }, { x: 420, opacity: 0 }, 18.08, 0.22, "power2.in");
  B.on("phone", 18.12).set("phone", { transformOrigin: "540px 700px" }).ft("phone", { x: -170, opacity: 0 }, { x: 0, opacity: 1 }, 18.08, 0.3, "power3.inOut");
  B.ft("mid", { opacity: 1 }, { opacity: 0 }, 18.16, 0.12, "none");
  // H42: Reels buttons, then one sheen
  B.on("ui", 18.64).ft("ui", { opacity: 0 }, { opacity: 1 }, 18.64, 0.14);
  B.set("sheen", { x: -420 }).ft("sheen", { x: -420 }, { x: 0 }, 18.73, 0.12, "none").ft("sheen", { x: 0 }, { x: 420 }, 18.85, 0.14, "none");
  return B.done(html);
};
