// node evaluate_fix.js agent|plain bugs/file.json : fixed = every screen of the reporting customer matches the clean app; harmed = a screen that was right for anyone is now wrong
const fs = require("fs"), { source, build, setup, clean, CUSTOMERS, WORKFLOWS } = require("../../engine/lab"), { fix, plainFix, apply } = require("./fix");
(async () => {
  const [, , which, file] = process.argv, name = file.match(/(\w+)\.json/)[1], bugs = JSON.parse(fs.readFileSync(file)), out = Array(bugs.length), t0 = Date.now(); let next = 0;
  const diag = Object.fromEntries(JSON.parse(fs.readFileSync(`eval/agent_${name}.json`)).map(d => [d.id, d]));
  const work = async () => { while (next < bugs.length) { const i = next++, b = bugs[i], log = [], d = diag[b.id];
    const r = which === "plain" ? await plainFix(b, log) : d && d.found ? await fix(b, d, log) : { approved: false, tried: ["no cause found"] };
    let fixed = false, harmed = [];
    if (r.approved) { const src = source(b), old = build(src), app = build(apply(src, r.edits)), env = setup(b);
      fixed = WORKFLOWS.every(w => app.run(w, env) === clean.run(w, env));
      for (const [n, c] of [["developer", {}], ...Object.entries(CUSTOMERS)]) for (const w of WORKFLOWS) if (old.run(w, c) === clean.run(w, c) && app.run(w, c) !== clean.run(w, c)) harmed.push(`${n} ${w}`); }
    out[i] = { id: b.id, fixed, harmed, ...r, log }; fs.writeFileSync(`eval/fix_${which}_${name}.json`, JSON.stringify(out.filter(Boolean), null, 1)); } };
  await Promise.all([work(), work(), work()]);
  for (const o of out) console.log(o.id, o.approved ? "approved" : "not approved", o.fixed ? "FIXED" : "not fixed", "harmed", o.harmed.length, "rounds", o.rounds || "-", "calls", o.log.length);
  console.log(which, file, { approved: out.filter(o => o.approved).length, fixed: out.filter(o => o.fixed && !o.harmed.length).length, approved_but_wrong: out.filter(o => o.approved && (!o.fixed || o.harmed.length)).length, harmful: out.filter(o => o.harmed.length).length, seconds: Math.round((Date.now() - t0) / 1000) });
})();
