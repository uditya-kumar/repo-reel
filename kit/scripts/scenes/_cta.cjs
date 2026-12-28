// The fixed CTA scene (DESIGN.md 6.1): nothing is added to it. Optional keys in script/reel.json -> cta:
//   keyword (default: read from the CTA line, Comment "KEYWORD"), shot, shotH (repo-header.png's height at 2560 wide)
module.exports = (L, s, reel) => L.ctaScene(s, reel.cta || {});
