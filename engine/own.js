// Runs the engineer on any app. The app is a "case file": what the customer said, your settings, their settings, and one function per screen.
const { agent } = require("./agent"), { another } = require("./model"), after = require("./after");
const BASE = { now: "2026-12-15T10:00:00Z", timezone: "UTC", locale: "en-GB", clock: "24h" };   // only used to read dates and amounts when the app has no such setting
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]]));
const visible = t => t.replace(/\t/g, "⇥").replace(/\ufeff/g, "");
const show = v => typeof v === "string" ? v : JSON.stringify(v), say = (ks, env) => ks.map(k => `${k}=${show(env[k])}`).join(" and ");
function check(c) { const bad = !c || typeof c !== "object" ? "The case file must export an object." : typeof c.complaint !== "string" ? "Add `complaint`: what the customer said, as text." : !c.ours || !c.theirs ? "Add `ours` and `theirs`: the settings where it works, and the customer's." : !c.screens || !Object.values(c.screens).length || Object.values(c.screens).some(f => typeof f !== "function") ? "Add `screens`: one function per screen, each taking settings and returning text." : null; if (bad) throw Error(bad); }
const differing = c => Object.keys(c.theirs).filter(k => !same(c.theirs[k], c.ours[k]));
const run = async (screens, w, env) => { try { return String(await screens[w](structuredClone(env))); } catch (e) { return `Error: ${e.message}`; } };   // a crash is something the customer sees too
// Every experiment the agent can ask for, run up front, so screens may be slow or asynchronous (a browser, a server, a command)
async function experiments(c, ks, tick = () => {}) { const sets = [[], ...ks.map(k => [k])], add = s => { const id = [...s].sort().join(); if (!sets.some(x => [...x].sort().join() === id)) sets.push(s); };
  ks.forEach((k, i) => ks.slice(i + 1).forEach(q => add([k, q]))); for (const s of [...sets]) add(ks.filter(k => !s.includes(k)));
  const jobs = Object.keys(c.screens).flatMap(w => sets.map(s => [w, s])), cache = new Map(); let n = 0;
  await Promise.all([...Array(c.parallel || 1)].map(async () => { while (n < jobs.length) { const [w, s] = jobs[n++]; cache.set(w + "|" + [...s].sort(), await run(c.screens, w, { ...c.ours, ...pick(c.theirs, s) })); tick(n, jobs.length); } })); return cache; }
// The app as the agent sees it, with every answer already in hand
function wrap(c, ks, cache) { const app = { run: (w, env) => visible(cache.get(w + "|" + ks.filter(k => k in env).sort())) };
  return { app, env: pick(c.theirs, ks), defaults: { ...BASE, ...c.ours }, workflows: Object.keys(c.screens), complaint: c.complaint, budget: Infinity, exact: true,
    role: `You are a forward deployed engineer. A customer says ${c.about || "an app"} misbehaves for them. It works on the developer's default setup. You can only run the app and read its screens; you cannot see its code. Be brief. On screens, ⇥ stands for a tab. The customer's settings are facts about them, not mistakes. If a setting says how much they have, such as 5000 clients, a screen that shows fewer is missing some, even when it shows more than the developer's.` }; }
async function investigate(c, log = [], tick) { check(c); const ks = differing(c); if (!ks.length) throw Error("`ours` and `theirs` are the same, so there is nothing to compare."); if (ks.length > 20) throw Error(`${ks.length} settings differ. Please leave out the ones that can't matter, down to 20.`);
  const cache = await experiments(c, ks, tick), runs = cache.size, get = (w, s) => cache.get(w + "|" + [...s].sort()); 
  let r = await agent(wrap(c, ks, cache), log);
  if (!r.found && log.some(l => l.a)) { another(log.filter(l => l.a).at(-1).model); r = await agent(wrap(c, ks, cache), log); }   // one second look, with a different model
  if (!r.found) return { found: null, runs, ks };
  const w = r.workflow, f = r.found, L = s => get(w, s).split("\n"), seen = new Set(f.flatMap(k => L(f.filter(x => x !== k)))), then = c.fixed && (await run(c.fixed, w, { ...c.ours, ...pick(c.theirs, f) })).split("\n"), wrong = L(f).filter(l => l.trim() && !seen.has(l) && !(then && then.includes(l)));   // with a fixed version at hand, keep only the lines it changes
  // put one part of the cause back on their full setup: does the wrong text go away? (With a single cause, the proof has shown that already.)
  const ways = (c.canChange || []).filter(k => f.includes(k)).filter(k => { if (f.length === 1) return true; const now = L(ks.filter(x => x !== k)), theirs = L(ks); return wrong.some(l => theirs.includes(l)) && !wrong.some(l => theirs.includes(l) && now.includes(l)); });
  const code = x => JSON.stringify(x), test = `test(${code(`${w} is right with ${say(f, c.theirs)}`)}, async () => {\n  const text = await screens[${code(w)}]({ ...ours, ${f.map(k => `${/^\w+$/.test(k) ? k : code(k)}: ${code(c.theirs[k])}`).join(", ")} });\n${wrong.length > 1 && !then ? "  // new lines on the broken screen: delete any that are right\n" : ""}${wrong.map(l => `  assert.ok(!text.split("\\n").includes(${code(l)}));`).join("\n") || "  // describe the right result here"}\n});`;
  const issue = after.issue({ complaint: c.complaint, app: { run: (_, e) => get(w, Object.keys(e)) }, env: pick(c.theirs, ks), w, found: f, runs, differ: ks.length, test, way: ways.length ? { act: `set ${ways[0]} back to ${show(c.ours[ways[0]])}`, catch: "" } : null, say, name: w });
  return { found: f, idle: r.idle, screen: w, why: r.why, runs, ks, wrong, ways, test, issue, screens: { ours: get(w, []), cause: get(w, f), theirs: get(w, ks), without: get(w, ks.filter(k => !f.includes(k))) } }; }
// Compare the app before and after a fix, for this customer and any others in the case file
async function checkFix(c, fixed) { const people = { "this customer": c.theirs, ...c.customers }, out = []; let runs = 0;
  for (const [who, env] of Object.entries(people)) for (const w of Object.keys(c.screens)) { const e = { ...c.ours, ...env }, a = await run(c.screens, w, e), b = await run(fixed, w, e); runs += 2; if (a !== b) out.push({ who, screen: w, before: a, after: b }); }
  return { runs, people: Object.keys(people).length, screens: Object.keys(c.screens).length, changed: out }; }
module.exports = { investigate, experiments, wrap, checkFix, differing, run, say, show, pick };
