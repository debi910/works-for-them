// node examples/run.js         prints the true cause of each bug: the smallest sets of settings where the faulty and fixed releases differ
// node examples/run.js agent   runs the engineer on each one and scores it
// node examples/run.js repeat  runs the engineer five more times on each, to see how steady the answers are
// node examples/run.js plain   gives the same AI the same screens in one call, without the experiments
const fs = require("fs"), path = require("path"), own = require("../engine/own"), { plain } = require("../engine/plain"), which = process.argv[2], out = path.join(__dirname, `../eval/${which === "repeat" ? "agent_repeats" : which}_own_apps.json`);
const files = fs.readdirSync(__dirname).filter(f => f.endsWith(".js") && f !== "run.js" && f.includes(process.argv[3] || ""));
async function truth(c) { const ks = own.differing(c), sets = [...ks.map(k => [k]), ...ks.flatMap((k, i) => ks.slice(i + 1).map(q => [k, q]))], bad = [];
  for (const w of Object.keys(c.screens)) for (const s of [[], ...sets, ks]) { const e = { ...c.ours, ...own.pick(c.theirs, s) }; if (await own.run(c.screens, w, e) !== await own.run(c.fixed, w, e)) bad.push({ w, s }); }
  if (bad.some(b => !b.s.length)) throw Error("broken on our own setup too"); if (!bad.some(b => b.s.length === ks.length)) throw Error("not broken on the customer's setup");
  const found = bad.filter(b => b.s.length <= 2), min = found.filter(b => !found.some(x => x.w === b.w && x.s.length < b.s.length && x.s.every(k => b.s.includes(k)))); return [...new Set(min.map(b => [...b.s].sort().join("+")))]; }
(async () => { const all = []; for (const f of which === "repeat" ? files.flatMap(f => Array(5).fill(f)) : files) { const c = require("./" + f), t = await truth(c); if (!which) { console.log(f, "true cause:", t.join(" or ")); continue; }
    const log = [], ks = own.differing(c), r = which !== "plain" ? await own.investigate(c, log) : await plain(own.wrap(c, ks, await own.experiments(c, ks)), log), got = r.found && [...r.found].sort().join("+"), result = !log.some(l => l.a) ? "no AI" : !got ? "none" : t.includes(got) ? "right" : "wrong";
    all.push({ id: f, result, found: r.found, dropped_by_code: r.idle, true_causes: t, screen: r.screen || r.workflow, why: r.why, runs: r.runs, ways: r.ways, log: which === "repeat" ? undefined : log }); console.log(f, result, "| said", got, "| true", t.join(" or "), "|", r.runs, "runs,", log.filter(l => l.a).length, "AI calls |", r.why || ""); }
  if (all.length) { if (!process.argv[3]) fs.writeFileSync(out, JSON.stringify(all, null, 1)); console.log(Object.fromEntries(["right", "wrong", "none", "no AI"].map(k => [k, all.filter(a => a.result === k).length]))); } })();
