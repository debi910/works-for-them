// Real bug: js-yaml 3.13.1, fixed in 3.14.0. https://github.com/nodeca/js-yaml/issues/526
const site = { name: "web", ports: [80, 443], owner: { team: "Site", email: "site@example.com" } };
const screens = yaml => ({
  "Saved file": s => yaml.safeDump(site, s),
  "Opened again": s => { const x = yaml.safeLoad(yaml.safeDump(site, s)); return ["name", "ports", "owner"].map(k => `${k}: ${x[k] === undefined ? "(empty)" : JSON.stringify(x[k])}`).join("\n"); },
});
module.exports = {
  about: "a tool that saves website settings in files",
  complaint: "I saved the settings for my site, and now the file won't open.",
  ours: { indent: 2, flowLevel: -1, condenseFlow: false, sortKeys: false, lineWidth: 80, noCompatMode: false },
  theirs: { indent: 4, flowLevel: 0, condenseFlow: true, sortKeys: true, lineWidth: -1, noCompatMode: true },
  screens: screens(require("yl3131")), fixed: screens(require("yl3140")),
};
