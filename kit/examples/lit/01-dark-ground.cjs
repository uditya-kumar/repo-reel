// Lit tier example A (DESIGN.md 5.10): the dark grounds. A haze ground, a gunmetal unit with real parts and a mirror
// reflection, a floor ring, coins that turn, cylinder and flat bars, an extruded number, a halo and a dim.
// A catalogue of the pieces, not a scene to reuse: build each reel's own objects from them.
module.exports = (L, s) => {
  const M = require("../lib/lit.cjs")(L), p = s.p, T = L.T;
  const unit = M.slab(`${p}-u`, 300, 330, 480, 330, "gunmetal",
    M.screws4(480, 330, 20) + M.engrave(52, 22, "Unit 01") + M.engrave(400, 22, "Out") +
    M.recess(`${p}-win`, 60, 70, 360, 150, M.band(`${p}-win`, 360, 150)) +
    M.lcd(`${p}-lcd`, 60, 240, 170, 54, "128 GB", T.lime) + M.vents(270, 244, 110, 48, 5) + M.lamp(`${p}-lm`, 420, 268, 9, T.lime),
    { depth: 16, ground: "dark", pool: T.lime, r: 14 });
  const html = M.ground(`${p}-g`, "haze", { col: T.lime, cy: 500, floor: 700 }) +
    M.ring(`${p}-rg`, 280, 660, 520, 46, T.lime, { r: 23 }) +
    M.mirror(unit, 300, 330, 480, 346, { fade: 160 }) + unit +
    M.coin(`${p}-c1`, 190, 900, 92, { col: "#8b7cf6", rim: "steel", mark: `<span style="font-size:74px;font-weight:800;color:#0e0f11">A</span>`, ground: "dark" }) +
    M.coin(`${p}-c2`, 190, 1130, 70, { col: "#2ec4a6", rim: "gold", mark: `<span style="font-size:54px;font-weight:800;color:#0e0f11">B</span>`, ground: "dark" }) +
    M.cyl(`${p}-cy1`, 400, 800, 130, 380, "#f2b632", "", { frac: 0.2 }) +
    M.cyl(`${p}-cy2`, 580, 800, 130, 380, "gold", "", { frac: 0.2 }) +
    M.cyl(`${p}-cy3`, 760, 800, 130, 380, "steel", "", { frac: 0.2 }) +
    M.bar(`${p}-b1`, 330, 1230, 600, 40, "#3ccf91") + M.bar(`${p}-b2`, 330, 1284, 600, 40, "#f0609e") +
    M.word3d(`${p}-w`, 800, 380, "8×", { size: 150 }) + M.halo(`${p}-h`, 380, 780, 170, 420, "#f2b632");
  const anim = M.sheen(`${p}-win`, 0.45) + M.lampOn(`${p}-lm`, 0.3) + M.ringOn(`${p}-rg`, 0.2) +
    M.turn(`${p}-c1`, 0.5) + M.sheen(`${p}-c1`, 1.2) + M.turn(`${p}-c2`, 0.9, { dir: -1 }) +
    M.growCyl(`${p}-cy1`, 0.6, 0.2, 0.9) + M.growCyl(`${p}-cy2`, 0.75, 0.2, 0.6) + M.growCyl(`${p}-cy3`, 0.9, 0.2, 0.4) +
    M.growBar(`${p}-b1`, 0.8, 0.9) + M.growBar(`${p}-b2`, 0.9, 0.35) + M.lampOn(`${p}-h`, 1.6) + M.dim(`#${p}-cy2, #${p}-cy3`, 2.2);
  return { lift: 0, svg: "", html, anim };
};
