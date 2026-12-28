module.exports = (L, s) => {
  const B = require("../lib/board.cjs")(s), { SB, Y } = B;
  const html =
    Y("phone", SB.phone(270, 1)) +
    Y("rig",
      Y("hang", SB.hangRec(330)) +
      Y("midA", SB.mid(655, 806)) +
      Y("midB", SB.mid(655, 700) + SB.chain(850, 655, 806), { hidden: true }) +
      Y("recOff", SB.recSign(330).replace(/<span /g, "<span data-layout-ignore ")) +
      Y("recOn", SB.recSign(330, 1), { hidden: true }) +
      Y("live", Y("lOff", SB.liveSign(800).replace(/<span /g, "<span data-layout-ignore ")) + Y("lFl", SB.liveSign(800, "flicker"), { hidden: true }))) +
    Y("zoom", SB.lastSign, { hidden: true });

  // H43: conveyor, phone up and the signs up under it
  B.ft("phone", { y: 0 }, { y: -1300 }, 19.25, 0.24, "power2.inOut").ft("rig", { y: 1300 }, { y: 0 }, 19.25, 0.24, "power2.inOut");
  B.set("rig", { y: 1300 });
  B.off("recOff", 19.36).on("recOn", 19.36); // H44 H45: lights on "It"
  B.ft("recOn", { filter: "brightness(1)" }, { filter: "brightness(1.3)" }, 19.92, 0.07).ft("recOn", { filter: "brightness(1.3)" }, { filter: "brightness(1)" }, 19.99, 0.2);
  // H46: LIVE tries to come on
  B.on("lFl", 20.64).off("lFl", 20.68).on("lFl", 20.71).off("lFl", 20.8);
  // H47: its chain snaps, it swings, then falls
  B.off("midA", 20.87).on("midB", 20.87);
  B.set("live", { transformOrigin: "850px 806px" }).ft("live", { rotation: 0 }, { rotation: -13 }, 20.87, 0.12, "power1.in");
  B.ft("live", { y: 0 }, { y: 1100 }, 21.08, 0.33, "power1.in").ft("live", { opacity: 1 }, { opacity: 0 }, 21.2, 0.13, "none");
  B.ft("midB", { opacity: 1 }, { opacity: 0 }, 21.1, 0.14, "none");
  // H48: the camera moves to the one sign left
  B.set("zoom", { transformOrigin: "540px 495px" });
  B.off("rig", 21.3).on("zoom", 21.3).ft("zoom", { y: 0, scale: 1 }, { y: 235, scale: 1.1 }, 21.3, 0.23, "power3.inOut");
  return B.done(html);
};
