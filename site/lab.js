// Browser stand-in for engine/lab.js: the build has already prepared each faulty app, so nothing is compiled in the page.
const clean = require("../engine/app"), CUSTOMERS = require("../engine/customers"), { DEFAULTS, WORKFLOWS } = clean;
const pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]])), setup = bug => bug.env || CUSTOMERS[bug.customer];
const differing = bug => Object.keys(setup(bug)).filter(k => setup(bug)[k] !== DEFAULTS[k]);
module.exports = { load: bug => bug.app, setup, pick, differing, CUSTOMERS, DEFAULTS, WORKFLOWS, clean };
