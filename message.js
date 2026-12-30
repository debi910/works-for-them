// Drafts the reply to the customer and the note for the product team. A person approves both before anything is sent.
const { setup } = require("./lab"), { ask, str, obj } = require("./model");
async function message(bug, diag, fix, log = []) {
  const env = setup(bug), status = !diag.found ? "NOT FOUND" : fix.approved ? "FIX READY" : "CAUSE FOUND";
  const facts = [`Complaint: "${bug.complaint}"`, `Screen: ${status === "NOT FOUND" ? "not known" : diag.workflow}`];
  if (diag.found) facts.push(`What goes wrong: ${diag.why}`, `It happens only with these settings: ${diag.found.map(k => `${k}=${env[k]}`).join(" and ")}`);
  if (status === "FIX READY") facts.push(`A fix is written and tested on a copy of the app: this customer's screen is right and ${fix.checked} screens across 13 setups were checked. It is NOT live. A person must approve it first.`);
  if (status === "CAUSE FOUND") facts.push("No safe fix yet: our attempts did not pass the checks. An engineer has to take over.");
  if (status === "NOT FOUND") facts.push("The cause was not found. Our tests did not reproduce a clear mistake. An engineer has to look, and it helps to ask the customer one useful question.");
  const j = await ask("You write for a clinic software company. Use only the facts given. Plain, warm, short words. Never blame the customer.",
    `${facts.join("\n")}\n\nWrite two texts.\ncustomer_message: 2 to 4 sentences to a clinic receptionist, no technical words or setting names. Say what we found (or that we haven't found it), and the exact state of the fix. Never say it is fixed, live or solved. Never promise a date, a refund, a later update, or that data already saved will be corrected. Never invent advice or workarounds.\nproduct_note: 2 to 3 sentences for the engineers with the screen, the exact settings that trigger it and the state of the fix.`, obj({ customer_message: str, product_note: str }), log);
  return { status, ...j };
}
// what code can check; a person still reads every message
function check(m) {
  const t = (m.customer_message || "").replace(/[’]/g, "'"), bad = [];
  if (!t) return ["empty"];
  if (/\b(is|are|has been|have been|now) (now )?(fixed|resolved|solved|live|corrected)\b/i.test(t) && !/\b(not|once|when|before|until|after|as soon as)\b/i.test(t)) bad.push("says it is already fixed");
  if (/refund|compensat|guarantee|we promise|by (tomorrow|today|monday|the end)|within \d|in \d+ (hours|days)|next week/i.test(t)) bad.push("makes a promise");
  if (/time ?zone|locale|env|nameStyle|screenWidth|clientCount|weekStart|null|undefined|UTC|database/i.test(t)) bad.push("technical words");
  if (m.status === "FIX READY" && !/approv|review|sign.?off|final check|before (it|we)|not (yet )?live/i.test(t)) bad.push("doesn't say the fix is waiting for approval");
  if (m.status !== "FIX READY" && /(have|written|tested|prepared) (a|the) (fix|solution)\b/i.test(t) && !/not|n't|yet/i.test(t)) bad.push("claims a fix that doesn't exist");
  if (t.split(/[.!?]\s/).length > 5) bad.push("too long");
  return bad;
}
module.exports = { message, check };
if (require.main === module) (async () => { const fs = require("fs"), n = process.argv[2], bugs = require(`./bugs/${n}.json`), by = f => Object.fromEntries(JSON.parse(fs.readFileSync(f)).map(x => [x.id, x])), D = by(`eval/agent_${n}.json`), F = by(`eval/fix_agent_${n}.json`), out = Array(bugs.length); let k = 0;
  const work = async () => { while (k < bugs.length) { const i = k++, b = bugs[i], log = [], m = await message(b, D[b.id], F[b.id] || {}, log); out[i] = { id: b.id, complaint: b.complaint, ...m, problems: check(m), calls: log.length }; } }; await Promise.all([work(), work(), work()]);
  fs.writeFileSync(`eval/messages_${n}.json`, JSON.stringify(out, null, 1)); for (const o of out) console.log(`## ${o.id} ${o.status} ${o.problems.join("; ") || "ok"}\n${o.complaint}\n> ${o.customer_message}\n* ${o.product_note}`); })();
