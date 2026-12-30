// The strong script: no AI. Picks workflows by keywords, runs them under the customer's setup and the developer's,
// flags screens that look broken or differ after hiding ordinary formatting differences, then narrows the settings one by one.
const { load, pick, differing, CUSTOMERS, WORKFLOWS } = require("./lab");
const { signature } = require("./read"), { DEFAULTS } = require("./lab");
const BUDGET = 150;
const WORDS = { book_appointment: "book booked booking appointment confirmation tomorrow slot", todays_appointments: "today todays list appointments schedule morning", invoice: "invoice bill total tax price charge receipt",
  monthly_report: "report month monthly payments revenue income books accountant", export_spreadsheet: "export download spreadsheet excel csv file columns open", import_spreadsheet: "import upload uploaded spreadsheet file balance balances",
  find_client: "find search client patient list name missing", reminder_message: "reminder sms text message email phone", take_payment: "payment pay paid card charged twice money", week_calendar: "calendar week days hours open branch" };
function rank(text) { const t = text.toLowerCase().match(/[a-z]+/g) || []; const sc = w => (WORDS[w] + " " + w.replace(/_/g, " ")).split(" ").filter(k => t.some(x => x === k || (k.length > 4 && x.startsWith(k)))).length; return [...WORKFLOWS].sort((a, b) => sc(b) - sc(a)); }
const broken = s => /went wrong|undefined|NaN|null|Invalid|Infinity|\[object/.test(s) || /^(Found|Payments|Rows in file|Clients): 0$/m.test(s) || /^(?!First).*: ?$/m.test(s);  // errors, empty values, zero results
function script(bug) {
  const app = load(bug.patches), env = CUSTOMERS[bug.customer], ks = differing(bug.customer), cache = new Map(); let runs = 0;
  const run = (w, s) => { const k = w + "|" + [...s].sort(); if (!cache.has(k)) { if (runs >= BUDGET) throw "budget"; runs++; cache.set(k, app.run(w, pick(env, s))); } return cache.get(k); };
  let found = null;
  try {
    const order = rank(bug.complaint); let target = null, bad = null;
    for (const w of order.slice(0, 5)) if (broken(run(w, ks))) { target = w; bad = s => broken(run(w, s)); break; }   // clearly broken screen
    if (!target) { target = order[0]; const base = signature(run(target, []), DEFAULTS); bad = s => signature(run(target, s), { ...DEFAULTS, ...pick(env, s) }) !== base; }  // values differ after translating dates, times and numbers
    let cur = [...ks]; if (!bad(cur)) return { found: null, runs, workflow: target };
    for (const k of ks) { const t = cur.filter(x => x !== k); if (bad(t)) cur = t; }    // drop every setting that isn't needed
    found = cur; return { found, runs, workflow: target };
  } catch (e) { if (e !== "budget") throw e; return { found, runs, workflow: null }; }
}
module.exports = { script, BUDGET };
