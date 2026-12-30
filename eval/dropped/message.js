// Drafts the reply to the customer and the note for the product team. A person approves both before anything is sent.
const { setup } = require("../../engine/lab"), { ask, str, obj } = require("../../engine/model");
async function message(bug, diag, fix, log = []) {
  const env = setup(bug), status = !diag.found ? "NOT FOUND" : fix.approved ? "FIX READY" : "CAUSE FOUND";
  const facts = [`Complaint: "${bug.complaint}"`, `Screen: ${status === "NOT FOUND" ? "not known" : diag.workflow}`];
  if (diag.found) facts.push(`What goes wrong: ${diag.why}`, `It happens only with these settings: ${diag.found.map(k => `${k}=${env[k]}`).join(" and ")}`);
  if (status === "FIX READY") facts.push(`A fix is written and tested on a copy of the app: this customer's screen is right and ${fix.checked} screens across 13 setups were checked. It is NOT live. A person must approve it first.`);
  if (status === "CAUSE FOUND") facts.push("There is no safe fix yet.");
  if (status === "NOT FOUND") facts.push("The cause was not found. Our tests did not reproduce a clear mistake.");
  const j = await ask("You write for a clinic software company. Use only the facts given. Plain, warm, short words. Never blame the customer.",
    `${facts.join("\n")}\n\nWrite two texts.\nfinding: 1 or 2 sentences to a clinic receptionist, no technical words or setting names. ${diag.found ? "Say in everyday words what goes wrong on their screen and roughly when." : "Say we looked into it and have not found the cause yet, and ask one useful question."} Say nothing about a fix, who is working on it, what happens next, dates, refunds or saved data; our system adds the status itself. Never invent advice.\nproduct_note: 1 or 2 sentences for the engineers with the screen and the exact settings that trigger it. Say nothing about the state of the fix.`, obj({ finding: str, product_note: str }), log);
  return { status, customer_message: j && `${factsOnly(j.finding)} ${STATUS[status].customer}`, product_note: j && `${j.product_note.trim()} ${STATUS[status].product(fix)}` };
}
// drop any sentence about who is working on it; only the status line below may say that
const factsOnly = t => t.trim().split(/(?<=[.!?])\s+/).filter(x => !/\b(we|our team|engineers?) (are|is|will|'re|'ll)\b|\b(fix|solution|update)\b/i.test(x)).join(" ");
// the state of the fix is a fact, so code writes it, not the model
const STATUS = {
  "FIX READY": { customer: "We have written a fix and tested it on a copy of the app. It is not live yet: a person on our side has to approve it first.", product: f => `A fix passed our checks on ${f.checked} screens across 13 setups. It is waiting for approval and is not live.` },
  "CAUSE FOUND": { customer: "We do not have a safe fix yet, so we have passed this to an engineer.", product: () => "No fix passed our checks, so an engineer needs to take over." },
  "NOT FOUND": { customer: "We have passed this to an engineer.", product: () => "Our tests did not find the cause, so an engineer needs to take over." } };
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
if (require.main === module) (async () => { const fs = require("fs"), n = process.argv[2], bugs = require(`../../bugs/${n}.json`), by = f => Object.fromEntries(JSON.parse(fs.readFileSync(f)).map(x => [x.id, x])), D = by(`eval/agent_${n}.json`), F = by(`eval/fix_agent_${n}.json`), out = Array(bugs.length); let k = 0;
  const work = async () => { while (k < bugs.length) { const i = k++, b = bugs[i], log = [], m = await message(b, D[b.id], F[b.id] || {}, log); out[i] = { id: b.id, complaint: b.complaint, ...m, problems: check(m), calls: log.length }; } }; await Promise.all([work(), work(), work()]);
  fs.writeFileSync(`eval/messages_${n}.json`, JSON.stringify(out, null, 1)); for (const o of out) console.log(`## ${o.id} ${o.status} ${o.problems.join("; ") || "ok"}\n${o.complaint}\n> ${o.customer_message}\n* ${o.product_note}`); })();
