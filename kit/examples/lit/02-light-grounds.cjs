// Lit tier example B (DESIGN.md 5.10): the light grounds. The page ground switches to the studio sweep at 1.6 s
// under a phone, a white card with a drop shadow, a brushed-steel plate and a coin with studio contact.
// The scene returns capLight: true, so the captions are dark for its whole length (DESIGN.md 8).
// A catalogue of the pieces, not a scene to reuse: build each reel's own objects from them.
module.exports = (L, s) => {
  const M = require("../lib/lit.cjs")(L), p = s.p, INK = M.INK;
  const ui = `<div style="position:absolute;left:28px;top:96px;font-size:20px;color:#686d7b">Send</div>` +
    `<div style="position:absolute;left:28px;top:128px;font-size:54px;font-weight:650;color:#15171d">12 files</div>` +
    `<div style="position:absolute;left:28px;top:230px;width:334px;height:64px;border-radius:14px;background:#f1f2f5"></div>` +
    `<div style="position:absolute;left:46px;top:250px;font-size:20px;color:#3d414b">to  Studio laptop</div>` +
    `<div id="${p}-btn" style="position:absolute;left:28px;top:720px;width:334px;height:60px;border-radius:16px;background:#5a5cf0;color:#fff;font-size:22px;font-weight:600;display:flex;align-items:center;justify-content:center">Send</div>` +
    M.touch(`${p}-tp`, 195, 750);
  const html = M.ground(`${p}-g1`, "page") + M.ground(`${p}-g2`, "studio", { floor: 1010, hidden: true }) +
    M.phone(`${p}-ph`, 110, 300, 360, ui, { ground: "studio" }) +
    M.slab(`${p}-pl`, 560, 360, 400, 260, "white", `<div style="position:absolute;left:28px;top:26px;font-size:26px;font-weight:650;color:${INK}">Receipt</div><div style="position:absolute;left:28px;top:70px;font-size:20px;color:#686d7b">12 files · 48 MB</div>` + M.bar(`${p}-pb`, 28, 180, 344, 22, "#5a5cf0", { track: "#e9ebf1" }), { ground: "page", r: 18 }) +
    M.slab(`${p}-st`, 580, 700, 360, 110, "steel", M.screws4(360, 110, 16, 6) + M.engrave(120, 44, "Brushed steel", { size: 17, on: "light" }), { ground: "studio", depth: 12 }) +
    M.coin(`${p}-c`, 760, 930, 80, { col: "#5b8def", rim: "steel", mark: `<span style="font-size:60px;font-weight:800;color:#0e0f11">F</span>`, ground: "studio" }) +
    `<div style="position:absolute;left:560px;top:250px;font-size:30px;font-weight:600;letter-spacing:.04em;color:${INK}">LABEL ON LIGHT</div>`;
  const anim = M.sheen(`${p}-ph`, 0.4) + M.touchAt(`${p}-tp`, 0.9) + M.growBar(`${p}-pb`, 1.0, 0.8) +
    M.groundSwitch(`${p}-g2`, 1.6) + M.sheen(`${p}-st`, 2.2) + M.turn(`${p}-c`, 2.4);
  // light grounds fill the frame: capLight turns the captions to dark ink over them (build-scenes fails without it)
  return { lift: 0, svg: "", html, anim, capLight: true };
};
