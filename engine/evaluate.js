// node evaluate.js script|plain|agent bugs/file.json : right = exactly one of the true smallest causes; none = no answer; wrong = a confident wrong answer
const fs = require("fs"), { truth } = require("./lab"), { script } = require("./script"), { agent } = require("./agent"), { plain } = require("./plain");
(async () => {
  const [, , which, file] = process.argv, bugs = JSON.parse(fs.readFileSync(file)), out = Array(bugs.length), t0 = Date.now(); let next = 0;
  const work = async () => { while (next < bugs.length) { const i = next++, b = bugs[i], log = [], r = which === "agent" ? await agent(b, log) : which === "plain" ? await plain(b, log) : script(b), t = truth(b);
    const same = s => r.found && s.length === r.found.length && s.every(k => r.found.includes(k));
    out[i] = { id: b.id, result: !r.found ? "none" : t.min.some(same) ? "right" : "wrong", ...r, true_causes: t.min, true_workflow: b.workflow, log };
    fs.writeFileSync(`eval/${which}_${file.match(/(\w+)\.json/)[1]}.json`, JSON.stringify(out.filter(Boolean), null, 1)); } };
  await Promise.all([work(), work(), work()]);
  const c = k => out.filter(o => o.result === k).length;
  if (process.argv[4]) for (const o of out) console.log(o.id, o.result, "found", JSON.stringify(o.found), "true", JSON.stringify(o.true_causes), "runs", o.runs, "calls", o.log.length, o.workflow, o.why || "");
  console.log(which, file, { right: c("right"), none: c("none"), wrong: c("wrong"), seconds: Math.round((Date.now() - t0) / 1000), most_runs: Math.max(...out.map(o => o.runs)) });
})();
