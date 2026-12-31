// The agent. A free open model reads the complaint and the screens; code runs the experiments and checks the proof.
const { load, pick, differing, setup, DEFAULTS, WORKFLOWS } = require("./lab"), { BUDGET } = require("./script"), { read } = require("./read");
const { ask, str, arr, obj } = require("./model");
const ROLE = "You are a forward deployed engineer. A customer says a clinic booking app misbehaves for them. It works on the developer's default setup. You can only run the app and read its screens; you cannot see its code. Be brief.";
const words = (t, e) => read(t, e).rest.replace(/\b[A-Z]{2,3}\b/g, "").replace(/[^\p{L}]/gu, "");   // names and labels, without dates, times, amounts
async function agent(bug, log = []) {
  const D = bug.defaults || DEFAULTS, W = bug.workflows || WORKFLOWS, role = bug.role || ROLE;   // another app brings its own settings, screens and description
  const app = load(bug), env = setup(bug), ks = differing(bug), cache = log.cache || new Map(); let runs = cache.size;
  const run = (w, s) => { const k = w + "|" + [...s].sort(); if (!cache.has(k)) { if (runs >= (bug.budget || BUDGET)) return null; runs++; cache.set(k, app.run(w, pick(env, s))); } return cache.get(k); };
  const E = s => ({ ...D, ...pick(env, s) }), lines = (w, s) => { const o = run(w, s); return o === null ? null : o.split("\n").map(t => { const r = read(t, E(s)); return { t, v: JSON.stringify(r), w: words(t, E(s)), k: JSON.stringify(r) + t }; }); };
  // 1. every screen is checked, so no model call is spent on guessing which one matters
  const p = { screens: W };
  // 2. code runs experiments: change one setting, then pairs, and note every effect that smaller sets don't already explain
  const options = [];
  for (const w of [...new Set(p.screens)]) {
    const base = lines(w, []); if (!base) break; const single = {}, V = l => bug.exact ? l.t : l.v, T = l => bug.exact ? l.t : l.w;   // exact: another app's screens are compared letter by letter
    const isNew = (l, refs, wordsToo) => !refs.some(r => r.some(x => V(x) === V(l))) || (wordsToo && !refs.some(r => r.some(x => T(x) === T(l))));   // a value or a wording not seen in any smaller experiment
    for (const k of ks) { const now = lines(w, [k]); if (!now) break; single[k] = now; const wt = k !== "nameStyle" && k !== "locale";
      const e = { add: now.filter(l => isNew(l, [base], wt)), gone: base.filter(l => isNew(l, [now], wt)) }; if (e.add.length || e.gone.length || now.length !== base.length) options.push({ w, s: [k], e }); }
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const A = single[ks[i]], B = single[ks[j]], now = lines(w, [ks[i], ks[j]]); if (!A || !B || !now) continue;
      const add = now.filter(l => isNew(l, [base, A, B], true)); if (add.length || now.length !== A.length + B.length - base.length) options.push({ w, s: [ks[i], ks[j]], e: { add, gone: [] } }); }
  }
  if (log.optionsOnly) return options;
  if (!options.length) return { found: null, runs, workflow: p.screens[0] };
  const hint = (t, s) => { const r = read(t, E(s)); return r.days.length ? ` [${r.days.map(d => d === 0 ? "today" : d === 1 ? "tomorrow" : d === -1 ? "yesterday" : d + " days from today").join(", ")}]` : ""; };
  const opts = options.slice(0, 120), txt = opts.map((o, i) => `${i + 1}. ${o.w}, ${o.s.map(k => `${k}=${env[k]} instead of ${D[k]}`).join(" AND ")}\n` + (o.e.add.slice(0, 7).map(l => `   now shows: ${l.t}${hint(l.t, o.s)}`).concat(o.e.gone.slice(0, 7).map(l => `   no longer shows: ${l.t}${hint(l.t, [])}`))).join("\n")).join("\n");
  const screens = [...new Set(opts.map(o => o.w))].map(w => `<${w}, developer's setup>\n${run(w, [])}\n<${w}, customer's full setup>\n${run(w, ks)}`).join("\n");
  const rejected = [];
  for (let round = 0; round < 2; round++) {
    // 3. the model decides which effect is a real fault that explains the complaint; most effects are normal
    const j = await ask(role, `Complaint: "${bug.complaint}"\n\n${screens}\n\nExperiments: what changed when only the listed settings were switched to the customer's. For two settings, only effects that neither causes alone are listed.\n${txt}\n${rejected.length ? "\nAlready ruled out:\n" + rejected.join("\n") + "\n" : ""}\nMost changes are normal: a different day because the clock differs, language, currency, tax style, fewer rows or days on a small screen by design. Read each effect as a careful person would: does the screen now say something false, contradictory, cut off or missing, given its own labels and the settings? If one setting's effect is normal by itself and the mistake appears only with a second one, choose the experiment with both. Name the screen and the smallest set of settings (one, or two together) that causes the mistake in the complaint. It is usually one of the experiments, but a mistake can also be something that should have changed and didn't; then give the settings you believe cause it. Leave settings empty if nothing explains the complaint.`,
      obj({ reasoning: str, mistake: str, screen: { type: "string", enum: W }, settings: arr({ type: "string", enum: ks }, 2) }), log);
    const o = j && j.settings.length ? { w: j.screen, s: [...new Set(j.settings)] } : null; if (!o) break;
    // 4. proof: the mistake must appear with only these settings, and vanish from the customer's screen when only these are put back
    const without = run(o.w, ks.filter(k => !o.s.includes(k))); if (without === null) break;
    const halves = o.s.length === 2 ? o.s : [];   // if one of the two settings is enough on its own, the smaller cause is the answer
    const rest = ks.filter(k => !o.s.includes(k)), show = s => run(o.w, s).split("\n").map(t => t + hint(t, s)).join("\n");
    const v = await ask(role, `Complaint: "${bug.complaint}"\nClaimed mistake: ${j.mistake}\nClaimed cause: ${o.s.map(k => `${k}=${env[k]}`).join(" and ")}\n\nA, developer's setup:\n${show([])}\n\nB, developer's setup with only the claimed cause switched on:\n${show(o.s)}\n\nC, customer's full setup:\n${show(ks)}\n\nD, customer's setup with only the claimed cause switched back (${o.s.map(k => `${k}=${D[k]}`).join(", ")}):\n${show(rest)}\n\n${halves.map((k, i) => `${"EF"[i]}, developer's setup with only ${k}=${env[k]}:\n${show([k])}\n\n`).join("")}Notes in [square brackets] are added by our tool and count days from the date in that setup; they are not on the screen.\n\nCheck each screen for this specific symptom. Judge what a customer sees, not whether some rule could explain it. A name, date or amount that belongs to a different setup is not the symptom.`,
      obj({ reasoning: str, symptom_on_B: { type: "boolean" }, symptom_on_C: { type: "boolean" }, symptom_on_D: { type: "boolean" }, ...Object.fromEntries(halves.map((_, i) => ["symptom_on_" + "EF"[i], { type: "boolean" }])) }), log);
    if (!v) break;
    if (run(o.w, o.s) === run(o.w, [])) v.symptom_on_B = false;   // the same text as the developer's own screen can't show the mistake, whatever the AI says
    halves.forEach((k, i) => { if (run(o.w, [k]) === run(o.w, [])) v["symptom_on_" + "EF"[i]] = false; });
    const idle = halves.find(k => run(o.w, halves.filter(x => x !== k)) === run(o.w, o.s));   // adding this one changes nothing on the screen, so it can't be part of the cause
    if (v.symptom_on_B && v.symptom_on_C && !v.symptom_on_D && idle) return { found: halves.filter(x => x !== idle), idle, runs, workflow: o.w, why: j.mistake };
    if (v.symptom_on_B && v.symptom_on_C && !v.symptom_on_D) return { found: halves.length && v.symptom_on_E !== v.symptom_on_F ? [halves[v.symptom_on_E ? 0 : 1]] : o.s, runs, workflow: o.w, why: j.mistake };
    // the mistake goes away without this setting, but this setting alone doesn't cause it: a second one must be involved, so try each partner
    if (!v.symptom_on_B && v.symptom_on_C && !v.symptom_on_D && o.s.length === 1) {
      const partners = ks.filter(k => k !== o.s[0]).map(k => ({ k, t: run(o.w, [o.s[0], k]) && show([o.s[0], k]) })).filter(x => x.t && x.t !== show(o.s));
      const q = partners.length && await ask(role, `Complaint: "${bug.complaint}"\nMistake: ${j.mistake}\n\nCustomer's full setup, where the mistake shows:\n${show(ks)}\n\n${o.s[0]}=${env[o.s[0]]} is needed for the mistake but doesn't cause it alone:\n${show(o.s)}\n\nHere it is combined with one more setting at a time:\n${partners.map(x => `<with ${x.k}=${env[x.k]}>\n${x.t}`).join("\n")}\n\nNotes in [square brackets] are added by our tool; they are not on the screen. Other differences are normal. Which one extra setting makes this same mistake appear? Answer none if no screen shows it.`,
        obj({ reasoning: str, extra_setting: { type: "string", enum: [...partners.map(x => x.k), "none"] } }), log);
      if (q && q.extra_setting !== "none") return { found: [o.s[0], q.extra_setting], runs, workflow: o.w, why: j.mistake };
    }
    rejected.push(`${o.w}, ${o.s.join(" and ")}: ${v.reasoning.slice(0, 400)}`);
  }
  return { found: null, runs, workflow: null };
}
module.exports = { agent };
