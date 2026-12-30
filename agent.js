// The agent. A free open model reads the complaint and the screens; code runs the experiments and checks the proof.
const { load, pick, differing, CUSTOMERS, DEFAULTS, WORKFLOWS } = require("./lab"), { BUDGET } = require("./script"), { read } = require("./read");
const fs = require("fs"), MODELS = (process.env.MODELS || "gemini-3.1-flash-lite").split(",");
const KEY = () => fs.readFileSync(process.env.GEMINI_KEY_FILE || "/root/.secrets/gemini", "utf8").trim();   // never stored in this repo
const spent = new Set();   // models whose free daily quota is used up
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ask(system, user, schema, log) { // tries each free model in turn; every failure is recorded
  for (let i = 0; i < 10; i++) { const left = MODELS.filter(m => !spent.has(m)); if (!left.length) break; const model = left[i % left.length]; let status = 0; try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": KEY() }, signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { temperature: 0, responseMimeType: "application/json", responseJsonSchema: schema } }) });
    status = res.status; const r = await res.json(); if (/PerDay/.test(JSON.stringify(r.error || ""))) spent.add(model); if (!res.ok) throw Error(status + " " + (r.error && r.error.message || "").slice(0, 160));
    const a = JSON.parse(r.candidates[0].content.parts.filter(p => p.text && !p.thought).map(p => p.text).join("")); log.push({ model, user, a, tokens: r.usageMetadata && r.usageMetadata.totalTokenCount }); return a;
  } catch (e) { log.push({ model, error: String(e).slice(0, 220) }); await sleep(status === 429 && !spent.has(model) ? 15000 : 1500); } }
  return null;
}
const str = { type: "string" }, arr = (items, n) => ({ type: "array", items, maxItems: n });
const obj = p => ({ type: "object", properties: p, required: Object.keys(p) });
const ABOUT = `book_appointment: confirmation after booking a client for tomorrow
todays_appointments: list of today's clients and times
invoice: bill for a client with tax and total
monthly_report: payments taken this month
export_spreadsheet: client file downloaded from the app
import_spreadsheet: balances after uploading the clinic's own file
find_client: search for a client, and the A to Z list
reminder_message: SMS or email sent to a client the day before
take_payment: charging a client's card
week_calendar: this week's days, opening hours, bookings per branch`;
const ROLE = "You are a forward deployed engineer. A customer says a clinic booking app misbehaves for them. It works on the developer's default setup. You can only run the app and read its screens; you cannot see its code. Be brief.";
const words = (t, e) => read(t, e).rest.replace(/\b[A-Z]{2,3}\b/g, "").replace(/[^\p{L}]/gu, "");   // names and labels, without dates, times, amounts
async function agent(bug, log = []) {
  const app = load(bug.patches), env = CUSTOMERS[bug.customer], ks = differing(bug.customer), cache = new Map(); let runs = 0;
  const run = (w, s) => { const k = w + "|" + [...s].sort(); if (!cache.has(k)) { if (runs >= BUDGET) return null; runs++; cache.set(k, app.run(w, pick(env, s))); } return cache.get(k); };
  const E = s => ({ ...DEFAULTS, ...pick(env, s) }), lines = (w, s) => { const o = run(w, s); return o === null ? null : o.split("\n").map(t => { const r = read(t, E(s)); return { t, v: JSON.stringify(r), w: words(t, E(s)), k: JSON.stringify(r) + t }; }); };
  // 1. every screen is checked, so no model call is spent on guessing which one matters
  const p = { screens: WORKFLOWS };
  // 2. code runs experiments: change one setting, then pairs, and note every effect that smaller sets don't already explain
  const options = [];
  for (const w of [...new Set(p.screens)]) {
    const base = lines(w, []); if (!base) break; const single = {}, V = l => l.v, T = l => l.w;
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
  const opts = options.slice(0, 120), txt = opts.map((o, i) => `${i + 1}. ${o.w}, ${o.s.map(k => `${k}=${env[k]} instead of ${DEFAULTS[k]}`).join(" AND ")}\n` + (o.e.add.slice(0, 7).map(l => `   now shows: ${l.t}${hint(l.t, o.s)}`).concat(o.e.gone.slice(0, 7).map(l => `   no longer shows: ${l.t}${hint(l.t, [])}`))).join("\n")).join("\n");
  const screens = [...new Set(opts.map(o => o.w))].map(w => `<${w}, developer's setup>\n${run(w, [])}\n<${w}, customer's full setup>\n${run(w, ks)}`).join("\n");
  const rejected = [];
  for (let round = 0; round < 2; round++) {
    // 3. the model decides which effect is a real fault that explains the complaint; most effects are normal
    const j = await ask(ROLE, `Complaint: "${bug.complaint}"\n\n${screens}\n\nExperiments: what changed when only the listed settings were switched to the customer's. For two settings, only effects that neither causes alone are listed.\n${txt}\n${rejected.length ? "\nAlready ruled out:\n" + rejected.join("\n") + "\n" : ""}\nMost changes are normal: a different day because the clock differs, language, currency, tax style, fewer rows or days on a small screen by design. Read each effect as a careful person would: does the screen now say something false, contradictory, cut off or missing, given its own labels and the settings? If one setting's effect is normal by itself and the mistake appears only with a second one, choose the experiment with both. Name the screen and the smallest set of settings (one, or two together) that causes the mistake in the complaint. It is usually one of the experiments, but a mistake can also be something that should have changed and didn't; then give the settings you believe cause it. Leave settings empty if nothing explains the complaint.`,
      obj({ reasoning: str, mistake: str, screen: { type: "string", enum: WORKFLOWS }, settings: arr({ type: "string", enum: ks }, 2) }), log);
    const o = j && j.settings.length ? { w: j.screen, s: [...new Set(j.settings)] } : null; if (!o) break;
    // 4. proof: the mistake must appear with only these settings, and vanish from the customer's screen when only these are put back
    const without = run(o.w, ks.filter(k => !o.s.includes(k))); if (without === null) break;
    const v = await ask(ROLE, `Complaint: "${bug.complaint}"\nClaimed mistake: ${j.mistake}\nClaimed cause: ${o.s.map(k => `${k}=${env[k]}`).join(" and ")}\n\nA, developer's setup:\n${run(o.w, [])}\n\nB, developer's setup with only the claimed cause switched on:\n${run(o.w, o.s)}\n\nC, customer's full setup:\n${run(o.w, ks)}\n\nD, customer's setup with only the claimed cause switched back (${o.s.map(k => `${k}=${DEFAULTS[k]}`).join(", ")}):\n${without}\n\nCheck each screen for this specific symptom. Judge what a customer sees, not whether some rule could explain it. A name, date or amount that belongs to a different setup is not the symptom.`,
      obj({ reasoning: str, symptom_on_B: { type: "boolean" }, symptom_on_C: { type: "boolean" }, symptom_on_D: { type: "boolean" } }), log);
    if (!v) break;
    if (v.symptom_on_B && v.symptom_on_C && !v.symptom_on_D) return { found: o.s, runs, workflow: o.w, why: j.mistake };
    rejected.push(`${o.w}, ${o.s.join(" and ")}: ${v.reasoning.slice(0, 400)}`);
  }
  return { found: null, runs, workflow: null };
}
module.exports = { agent };
