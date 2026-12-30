// After the cause is known: write a fix, prove it on this customer, and check it on everyone else. Nothing is approved unless every check passes.
const { source, build, setup, differing, pick, CUSTOMERS, DEFAULTS, WORKFLOWS } = require("../../engine/lab"), { ask, str, arr, obj } = require("../../engine/model");
const ROLE = "You are a forward deployed engineer fixing a clinic booking app. Fix the root cause with the smallest change. Never special-case one customer, country or currency by name. Be brief.";
const EDIT = obj({ reasoning: str, edits: arr(obj({ find: str, replace: str }), 3) });
const toks = t => new Set(t.match(/\w+/g) || []);
function nearest(src, find) { const f = toks(find); let best = "", top = -1; for (const l of src.split("\n")) { const n = [...toks(l)].filter(x => f.has(x)).length; if (n > top) { top = n; best = l; } } return best.trim(); }
function apply(src, edits) { let s = src; if (!edits.length) throw Error("no edit given"); for (const { find, replace } of edits) { const n = find ? s.split(find).length - 1 : 0; if (n !== 1) throw Error(`the find text must match the code exactly once, it matched ${n} times. ${n ? "Use a longer piece" : "The closest line in the code is"}: ${nearest(s, find)}`); s = s.replace(find, () => replace); } return s; }
async function fix(bug, diag, log = []) {
  const src = source(bug), before = build(src), env = setup(bug), ks = differing(bug), cause = diag.found, claimed = diag.workflow, tried = [];
  const D = pick(env, ks.filter(k => !cause.includes(k)));   // this customer with only the cause put back
  for (let round = 0; round < 5; round++) { let w = claimed;
    const j = await ask(ROLE, `Complaint: "${bug.complaint}"\nScreen: ${w}\nMistake: ${diag.why}\nCause, proved by experiment: it happens only when ${cause.map(k => `${k}=${env[k]}`).join(" and ")}\n\nDeveloper's setup, correct:\n${before.run(w, {})}\n\nCustomer's setup, wrong:\n${before.run(w, env)}\n\nCustomer's setup with only the cause put back, correct:\n${before.run(w, D)}\n\nThe app's code:\n${src}\n${tried.length ? "\nEarlier fixes that failed:\n" + tried.join("\n") + "\n" : ""}\nGive the edits. Each find must be copied exactly from the code and appear in it only once.${tried.length ? " Try a different fix from the ones above." : ""}`, EDIT, log, round ? 0.8 : 0);
    if (!j) break; let after; try { after = build(apply(src, j.edits)); if (after.run(w, env) === before.run(w, env)) w = WORKFLOWS.find(x => after.run(x, env) !== before.run(x, env)) || w; } catch (e) { tried.push(`${JSON.stringify(j.edits).slice(0, 500)}: ${e.message}`); continue; }
    const fail = [], shared = [];
    if (after.run(w, env) === before.run(w, env)) fail.push("the customer's screen did not change");
    if (/went wrong/.test(after.run(w, env))) fail.push("the customer's screen shows an error: " + after.run(w, env));
    if (after.run(w, D) !== before.run(w, D)) fail.push("it changed the customer's screen even without the cause");
    let checked = 0;
    for (const [name, c] of [["developer", {}], ...Object.entries(CUSTOMERS)]) for (const s of WORKFLOWS) { checked++; const a = before.run(s, c), b = after.run(s, c); if (a === b || (c === env && s === w)) continue;
      const exposed = cause.every(k => c[k] !== undefined && c[k] !== DEFAULTS[k]);
      if (!exposed) fail.push(`it changed ${s} for ${name}, who doesn't have the cause`); else shared.push({ name, s, a, b }); }
    const all = c => Object.entries({ ...DEFAULTS, ...c }).map(([k, v]) => `${k}=${v}`).join(", ");
    if (!fail.length) { // a second look at what a person would see
      const v = await ask(ROLE, `Complaint: "${bug.complaint}"\nMistake: ${diag.why}\nThis customer's settings: ${all(env)}\n\n${w} before the fix:\n${before.run(w, env)}\n\nAfter the fix:\n${after.run(w, env)}\n\nIs the mistake completely gone, with every value on the screen right for this customer?`, obj({ reasoning: str, mistake_gone: { type: "boolean" } }), log);
      if (!v) break; if (!v.mistake_gone) fail.push("the mistake is still there: " + v.reasoning.slice(0, 300)); }
    if (!fail.length && shared.length) { // customers with the same settings may be helped or harmed: compare the two versions without saying which is the fix
      const pairs = shared.slice(0, 12).map((x, i) => ({ ...x, first: i % 2 ? x.b : x.a, second: i % 2 ? x.a : x.b }));
      const v = await ask(ROLE, `Two versions of the app differ. One of them has this mistake for some customers: ${diag.why} (reported as: "${bug.complaint}")\n\n${pairs.map((x, i) => `Case ${i + 1}, ${x.s} for a clinic with ${all(CUSTOMERS[x.name])}\nfirst:\n${x.first}\nsecond:\n${x.second}`).join("\n\n")}\n\nFor each case, judge by that clinic's own settings which version of the screen is right.`,
        obj({ cases: arr(obj({ case: { type: "integer" }, reasoning: str, right: { type: "string", enum: ["first", "second", "both", "unsure"] } }), 12) }), log);
      if (!v) break; for (const c of v.cases) { const x = pairs[c.case - 1]; if (x && c.right === (c.case % 2 ? "first" : "second")) fail.push(`it breaks ${x.s} for ${x.name}, which was right before (${all(CUSTOMERS[x.name])}): ${c.reasoning.slice(0, 250)}`); } }
    if (!fail.length) return { approved: true, edits: j.edits, why: j.reasoning, checked, also_helped: [...new Set(shared.map(x => x.name))].filter(n => n !== bug.customer), rounds: round + 1 };
    tried.push(`${JSON.stringify(j.edits).slice(0, 700)}: ${[...new Set(fail)].slice(0, 5).join("; ")}`);
  }
  return { approved: false, tried };
}
async function plainFix(bug, log = []) { // comparison: the same model with the complaint and the code only
  const src = source(bug), tried = [];
  for (let i = 0; i < 4; i++) { const j = await ask(ROLE, `Complaint: "${bug.complaint}"\n\nThe app's code:\n${src}\n${tried.length ? "\nThese edits could not be applied:\n" + tried.join("\n") + "\n" : ""}\nFind the mistake and give the edits. Each find must be copied exactly from the code and appear in it only once.`, EDIT, log);
    if (!j) break; try { build(apply(src, j.edits)).run(WORKFLOWS[0], {}); return { approved: true, edits: j.edits, why: j.reasoning, rounds: i + 1 }; } catch (e) { tried.push(JSON.stringify(j.edits).slice(0, 500) + ": " + e.message); } }
  return { approved: false, tried };
}
module.exports = { fix, plainFix, apply };
