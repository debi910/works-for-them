// Real bug: js-yaml 5.5.0, fixed in 5.5.1. https://github.com/nodeca/js-yaml/issues/815
const machine = { region: "eu", size: 2 }, servers = { web: machine, api: machine, db: { region: "us", size: 4 } };   // web and api share one description
const screens = yaml => ({
  "Saved file": s => yaml.dump(servers, s),
  "Opened again": s => { const x = yaml.load(yaml.dump(servers, s)); return Object.keys(x).map(k => `${k}: ${x[k].region}, size ${x[k].size}`).join("\n"); },
});
module.exports = {
  about: "a tool that keeps server settings in files",
  complaint: "The file saves without any warning, but then it refuses to open.",
  ours: { indent: 2, sortKeys: false, lineWidth: 80, quoteStyle: "single", forceQuotes: false, seqInlineFirst: true },
  theirs: { indent: 4, sortKeys: true, lineWidth: 40, quoteStyle: "double", forceQuotes: true, seqInlineFirst: false },
  screens: screens(require("yl550")), fixed: screens(require("yl551")),
};
