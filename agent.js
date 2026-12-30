// The agent. A free open model reads the complaint and the screens; code runs the experiments and checks the proof.
const { load, pick, differing, CUSTOMERS, DEFAULTS, WORKFLOWS } = require("./lab"), { BUDGET } = require("./script"), { read } = require("./read");
const URL = "http://127.0.0.1:8099/v1/chat/completions";
async function ask(system, user, schema, log, effort = "low") {
  const body = { messages: [{ role: "system", content: system }, { role: "user", content: user }], temperature: 0, seed: 1, max_tokens: 1600, chat_template_kwargs: { reasoning_effort: effort }, response_format: { type: "json_schema", json_schema: { name: "a", schema } } };
  for (let i = 0; i < 2; i++) { try {
    const r = await (await fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(600000) })).json();
    const a = JSON.parse(r.choices[0].message.content); log.push({ user, a }); return a; } catch (e) { log.push({ user, error: String(e) }); body.seed++; body.temperature = 0.3; } }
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
const loose = s => s.includes("nameStyle") || s.includes("locale");   // names or language differ, so compare values only
const words = (t, e) => read(t, e).rest.replace(/\b[A-Z]{2,3}\b/g, "").replace(/[^a-z]/gi, "");   // names and labels, without dates, times, amounts
async function agent(bug, log = []) {
  const app = load(bug.patches), env = CUSTOMERS[bug.customer], ks = differing(bug.customer), cache = new Map(); let runs = 0;
  const run = (w, s) => { const k = w + "|" + [...s].sort(); if (!cache.has(k)) { if (runs >= BUDGET) return null; runs++; cache.set(k, app.run(w, pick(env, s))); } return cache.get(k); };
  const E = s => ({ ...DEFAULTS, ...pick(env, s) }), lines = (w, s) => { const o = run(w, s); return o === null ? null : o.split("\n").map(t => ({ t, k: JSON.stringify(read(t, E(s))) + (s.includes("nameStyle") || s.includes("locale") ? "" : words(t, E(s))) })); };
  // 1. the model picks the screens worth looking at
  const p = await ask(ROLE, `Complaint: "${bug.complaint}"\nScreens:\n${ABOUT}\nPick the two or three screens most likely to show this, best first.`, obj({ screens: arr({ type: "string", enum: WORKFLOWS }, 3) }), log);
  if (!p) return { found: null, runs, workflow: null };
  // 2. code runs experiments: change one setting, then pairs, and note every effect that smaller sets don't already explain
  const options = [];
  for (const w of [...new Set(p.screens)]) {
    const base = lines(w, []); if (!base) break; const known = new Set(base.map(l => l.k)), single = {};
    const bare = lines(w, []).map(l => JSON.stringify(read(l.t, DEFAULTS)));
    const effect = (s, seen) => { const now = lines(w, s); if (!now) return null; const keys = new Set(now.map(l => l.k)); return { add: now.filter(l => !seen.has(l.k) && !(loose(s) && (bare.includes(l.k) || [...seen].some(x => x.startsWith(l.k))))), gone: base.filter((l, i) => !(loose(s) ? keys.has(bare[i]) : keys.has(l.k))), keys }; };
    for (const k of ks) { const e = effect([k], known); if (!e) break; single[k] = e; if (e.add.length || e.gone.length) options.push({ w, s: [k], e }); }
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const A = single[ks[i]], B = single[ks[j]]; if (!A || !B) continue; const e = effect([ks[i], ks[j]], new Set([...known, ...A.keys, ...B.keys])); if (!e) break;
      e.gone = e.gone.filter(l => A.keys.has(l.k) && B.keys.has(l.k)); if (e.add.length || e.gone.length) options.push({ w, s: [ks[i], ks[j]], e }); }
  }
  if (!options.length) return { found: null, runs, workflow: p.screens[0] };
  const hint = (t, s) => { const r = read(t, E(s)); return r.days.length ? ` [${r.days.map(d => d === 0 ? "today" : d === 1 ? "tomorrow" : d === -1 ? "yesterday" : d + " days from today").join(", ")}]` : ""; };
  const txt = options.slice(0, 26).map((o, i) => `${i + 1}. ${o.w}, ${o.s.map(k => `${k}=${env[k]} instead of ${DEFAULTS[k]}`).join(" AND ")}\n` + (o.e.add.slice(0, 3).map(l => `   now shows: ${l.t}${hint(l.t, o.s)}`).concat(o.e.gone.slice(0, 3).map(l => `   no longer shows: ${l.t}${hint(l.t, [])}`))).join("\n")).join("\n");
  // 3. the model decides which effect is a real fault that explains the complaint; most effects are normal
  const j = await ask(ROLE, `Complaint: "${bug.complaint}"\n\nExperiments: what changed when only the listed settings were switched to the customer's. Most changes are normal (a different clock time, tax style, fewer rows on a small screen). At most one is the bug. Compare what each screen should logically say with what it says.\n${txt}\n\nRead each effect as a careful person would: does the screen now say something false, contradictory or missing, given its own labels and the settings? For example "tomorrow" that is not tomorrow, a total that doesn't add up, a row that vanished, a list out of order. Choose the experiment whose effect is a real mistake and best fits the complaint. Answer 0 only if every effect is clearly normal.`,
    obj({ best_two_candidates_and_why: { type: "string", maxLength: 400 }, experiment: { type: "integer" } }), log, "medium");
  const o = j && options[j.experiment - 1]; if (!o) return { found: null, runs, workflow: null };
  // 4. proof: with only these settings put back to normal, the customer's screen must change
  const fixed = lines(o.w, ks.filter(k => !o.s.includes(k))), full = lines(o.w, ks);
  if (fixed && full && fixed.map(l => l.k).join() === full.map(l => l.k).join()) return { found: null, runs, workflow: o.w, why: "proof failed" };
  return { found: o.s, runs, workflow: o.w, why: j.best_two_candidates_and_why };
}
module.exports = { agent };
