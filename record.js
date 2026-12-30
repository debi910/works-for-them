// node record.js bugs/file.json id... : records the agent's real answers for a demo case, with the exact input each answer was given for
const fs = require("fs"), { agent } = require("./engine/agent"), { truth } = require("./engine/lab");
(async () => { const [, , file, ...ids] = process.argv, out = fs.existsSync("eval/demo_recordings.json") ? JSON.parse(fs.readFileSync("eval/demo_recordings.json")) : [];
  await Promise.all(JSON.parse(fs.readFileSync(file)).filter(b => ids.includes(b.id)).map(async b => { const log = [], r = await agent(b, log), t = truth(b), ok = r.found && t.min.some(m => m.length === r.found.length && m.every(k => r.found.includes(k)));
    const rec = { id: b.id, recorded: new Date().toISOString(), result: !r.found ? "none" : ok ? "right" : "wrong", ...r, true_causes: t.min, log }; const i = out.findIndex(x => x.id === b.id); if (i >= 0) out[i] = rec; else out.push(rec); console.log(b.id, rec.result, r.found, r.why, log.length); }));
  fs.writeFileSync("eval/demo_recordings.json", JSON.stringify(out, null, 1)); })();
