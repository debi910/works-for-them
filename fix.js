// After the cause is known: write a fix, prove it on this customer, and check it on everyone else. Nothing is approved unless every check passes.
const { source, build, setup, differing, pick, CUSTOMERS, DEFAULTS, WORKFLOWS } = require("./lab"), { ask, str, arr, obj } = require("./model");
const ROLE = "You are a forward deployed engineer fixing a clinic booking app. Fix the root cause with the smallest change. Never special-case one customer, country or currency by name. Be brief.";
const EDIT = obj({ reasoning: str, edits: arr(obj({ find: str, replace: str }), 3) });
function apply(src, edits) { let s = src; if (!edits.length) throw Error("no edit given"); for (const { find, replace } of edits) { const n = find ? s.split(find).length - 1 : 0; if (n !== 1) throw Error(`the find text must match the code exactly once, it matched ${n} times: ${find.slice(0, 80)}`); s = s.replace(find, () => replace); } return s; }
async function fix(bug, diag, log = []) {
  const src = source(bug), before = build(src), env = setup(bug), ks = differing(bug), cause = diag.found, w = diag.workflow, tried = [];
  const D = pick(env, ks.filter(k => !cause.includes(k)));   // this customer with only the cause put back
  for (let round = 0; round < 4; round++) {
    const j = await ask(ROLE, `Complaint: "${bug.complaint}"\nScreen: ${w}\nMistake: ${diag.why}\nCause, proved by experiment: it happens only when ${cause.map(k => `${k}=${env[k]}`).join(" and ")}\n\nDeveloper's setup, correct:\n${before.run(w, {})}\n\nCustomer's setup, wrong:\n${before.run(w, env)}\n\nCustomer's setup with only the cause put back, correct:\n${before.run(w, D)}\n\nThe app's code:\n${src}\n${tried.length ? "\nEarlier fixes that failed:\n" + tried.join("\n") + "\n" : ""}\nGive the edits. Each find must be copied exactly from the code and appear in it only once.`, EDIT, log);
    if (!j) break; let after; try { after = build(apply(src, j.edits)); after.run(w, env); } catch (e) { tried.push(`${JSON.stringify(j.edits).slice(0, 500)}: ${e.message}`); continue; }
    const fail = [], shared = [];
    if (after.run(w, env) === before.run(w, env)) fail.push("the customer's screen did not change");
    if (/went wrong/.test(after.run(w, env))) fail.push("the customer's screen shows an error: " + after.run(w, env));
    if (after.run(w, D) !== before.run(w, D)) fail.push("it changed the customer's screen even without the cause");
    let checked = 0;
    for (const [name, c] of [["developer", {}], ...Object.entries(CUSTOMERS)]) for (const s of WORKFLOWS) { checked++; const a = before.run(s, c), b = after.run(s, c); if (a === b || (c === env && s === w)) continue;
      const exposed = cause.every(k => c[k] !== undefined && c[k] !== DEFAULTS[k]);
      if (!exposed) fail.push(`it changed ${s} for ${name}, who doesn't have the cause`); else shared.push({ name, s, a, b }); }
    if (!fail.length) { // a second look at what a person would see
      const v = await ask(ROLE, `Complaint: "${bug.complaint}"\nMistake: ${diag.why}\nThis customer's settings: ${ks.map(k => `${k}=${env[k]}`).join(", ")}\n\nThis customer's ${w} before the fix:\n${before.run(w, env)}\n\nAfter the fix:\n${after.run(w, env)}\n\n${shared.slice(0, 6).map((x, i) => `Other change ${i + 1}, customer ${x.name} (${Object.entries(CUSTOMERS[x.name]).map(([k, v]) => `${k}=${v}`).join(", ")}), ${x.s}\nbefore:\n${x.a}\nafter:\n${x.b}`).join("\n\n")}\n\nFirst question: is the mistake completely gone for this customer, with every value on the screen right? Second question, for the other changes: those customers share the cause, so their screens were wrong before too and a change is expected. Their own settings decide language, first day of the week and so on. Say other_change_wrong only if an AFTER screen is false, contradictory or missing something by its own labels.`, obj({ reasoning: str, mistake_gone: { type: "boolean" }, other_change_wrong: { type: "boolean" } }), log);
      if (!v) break; if (!v.mistake_gone) fail.push("the mistake is still there: " + v.reasoning.slice(0, 300)); else if (v.other_change_wrong) fail.push("it breaks another customer: " + v.reasoning.slice(0, 300)); }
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
