module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;
  const card = SB.pic(120, 420, 840, 472) + SB.capFrame(120, 420, 840, 472) + SB.playUi; // the saved video as scene 2 left it
  const on = SB.tile(320, 340, 440, { sheen: 1 }).replace("position:absolute;left:48%", `position:absolute;left:48%" id="${B.p}-sheen" data-x="`);
  const win = SB.osTile(330, 1040, "windows", ".EXE"), lin = SB.osTile(750, 1040, "linux", "FLATPAK");
  const html =
    Y("card", card) +
    Y("file", SB.fileName) +
    Y("off", SB.tile(320, 340, 440, { off: 1 }), { hidden: true }) +
    Y("lit", on, { hidden: true }) +
    Y("name", SB.name3d, { hidden: true }) +
    Y("win", win, { hidden: true }) + Y("lin", lin, { hidden: true }) +
    Y("d1", SB.dust(330, 1240, 190), { hidden: true }) + Y("d2", SB.dust(750, 1240, 190), { hidden: true });

  // H22: the video card turns; its back is the Obs Lite tile
  B.set("card", { transformOrigin: "540px 656px", transformPerspective: 1100 });
  B.ft("card", { rotationY: 0, y: 0, scale: 1 }, { rotationY: 90, y: -96, scale: 0.7 }, 9.38, 0.14, "power1.in");
  B.ft("file", { opacity: 1 }, { opacity: 0 }, 9.36, 0.1, "none");
  B.off("card", 9.52).on("off", 9.52);
  B.set("off", { transformOrigin: "540px 560px", transformPerspective: 1100 });
  B.ft("off", { rotationY: -90 }, { rotationY: -52 }, 9.52, 0.08, "none").ft("off", { rotationY: -52 }, { rotationY: 0 }, 9.6, 0.22);
  B.off("off", 9.95).on("lit", 9.95); // H23
  B.set("lit", { transformOrigin: "540px 560px" }).ft("lit", { scale: 1.03 }, { scale: 1 }, 9.95, 0.17);
  B.on("name", 10.45).ft("name", { y: 40, opacity: 0 }, { y: 0, opacity: 1 }, 10.45, 0.27); // H24
  B.set("sheen", { x: -330 }).ft("sheen", { x: -330 }, { x: 0 }, 10.6, 0.15, "none").ft("sheen", { x: 0 }, { x: 330 }, 10.75, 0.15, "none"); // H25
  // H26, H27: each OS tile drops onto its word
  [["win", "d1", 11.28], ["lin", "d2", 11.94]].forEach(([id, d, at], i) => {
    const hit = at + 0.19;
    B.on(id, at).set(id, { transformOrigin: `${i ? 750 : 330}px 1240px` });
    B.ft(id, { y: -120, opacity: 0 }, { y: -84, opacity: 1 }, at, 0.06, "none").ft(id, { y: -84 }, { y: 0 }, at + 0.06, 0.13, "power1.in");
    B.ft(id, { scaleY: 0.96 }, { scaleY: 1.01 }, hit, 0.13).ft(id, { scaleY: 1.01 }, { scaleY: 1 }, hit + 0.13, 0.2);
    B.on(d, hit - 0.02).ft(d, { opacity: 1, y: 0 }, { opacity: 0, y: -24 }, i ? 12.18 : hit + 0.12, i ? 0.3 : 0.4, "power1.out");
  });
  // the name and OS tiles whip off left; the hero tile is carried on
  ["name", "win", "lin"].forEach((id) => B.ft(id, { x: 0, filter: "blur(0px)" }, { x: -1100, filter: "blur(14px)" }, 12.4, 0.15, "power3.in"));
  return B.done(html);
};
