// Loads a buggy copy of the app and works out, by comparing with the clean app, which settings really cause the bug.
const fs = require("fs"), path = require("path"), CUSTOMERS = require("./customers");
const SRC = fs.readFileSync(path.join(__dirname, "app.js"), "utf8"), clean = require("./app"), { DEFAULTS, WORKFLOWS } = clean;
function load(patches) {
  let s = SRC;
  for (const { find, replace } of patches) { if (s.split(find).length !== 2) throw Error("find text must occur exactly once: " + find.slice(0, 60)); s = s.replace(find, () => replace); }
  const m = { exports: {} }; new Function("module", "require", s)(m, require); return m.exports;
}
const pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]]));
const differing = c => Object.keys(CUSTOMERS[c]).filter(k => CUSTOMERS[c][k] !== DEFAULTS[k]);
function truth(bug) { // smallest sets of settings that make the bug appear
  const app = load(bug.patches), env = CUSTOMERS[bug.customer], ks = differing(bug.customer), min = [];
  const shows = s => app.run(bug.workflow, pick(env, s)) !== clean.run(bug.workflow, pick(env, s));
  const subsets = [...Array(1 << ks.length).keys()].map(b => ks.filter((_, i) => b >> i & 1)).sort((a, b) => a.length - b.length);
  for (const s of subsets) if (!min.some(m => m.every(k => s.includes(k))) && shows(s)) min.push(s);
  return { app, min, inCustomer: shows(ks), inDefault: WORKFLOWS.some(w => app.run(w, {}) !== clean.run(w, {})) };
}
module.exports = { load, truth, pick, differing, CUSTOMERS, DEFAULTS, WORKFLOWS, clean };
if (require.main === module) { // node lab.js bugs/file.json : validate a set of planted bugs
  const bugs = JSON.parse(fs.readFileSync(process.argv[2])); let bad = 0, two = 0, crash = 0; const WORDS = /time ?zone|locale|currency|week ?start|screen ?width|network|role|branch(es)? setting|client ?count|setting|utc|decimal/i;
  for (const b of bugs) {
    const e = []; let t; try { t = truth(b); } catch (x) { console.log(b.id, "ERROR", x.message); bad++; continue; }
    if (!t.inCustomer) e.push("bug does not show for this customer"); if (t.inDefault) e.push("bug also shows on the developer's default setup");
    if (!t.min.length || t.min[0].length > 2) e.push("needs more than 2 settings"); if (t.min.length > 2) e.push("too many different causes: " + t.min.length);
    if (WORDS.test(b.complaint)) e.push("complaint gives the cause away: " + b.complaint.match(WORDS)[0]);
    if (t.min[0] && t.min[0].length === 2) two++; if (/went wrong/.test(t.app.run(b.workflow, CUSTOMERS[b.customer]))) crash++;
    if (e.length) { bad++; console.log(b.id, "PROBLEM:", e.join("; ")); } }
  console.log(JSON.stringify({ bugs: bugs.length, problems: bad, needing_two_settings: two, showing_an_error_message: crash, customers: new Set(bugs.map(b => b.customer)).size, workflows: new Set(bugs.map(b => b.workflow)).size }));
}
