// Fixed CTA scene (DESIGN.md 6.1). Content comes from script/reel.json -> cta:
//   { "trust": [], "device": false }                      the scaffold default: a one-line CTA,
//                                                          Comment "KEYWORD" and I'll DM you the GitHub repo link!
//   optional: "mode": "comment" (default) | "follow", "keyword": "SEND" (default: read from the CTA line),
//             "follow": the word that starts beat B (default "comment" / "follow")
//   trust plates, when the CTA line names them:
//   "trust": [ { "text": "No server", "kind": "x", "word": "server" },
//              { "text": "No account", "kind": "x", "word": "account" },
//              { "text": "Runs on your PC", "word": "PC" } ]
// All trust items but the last stack on top, the last sits under the device. Each pops on its spoken word.
// Comment mode: repo window, "Comment KEYWORD" with the lime underline, Comment -> Commented click, no URL plate.
module.exports = (L, s, reel) => L.ctaScene(s, { url: reel.url, ...(reel.cta || {}) });
