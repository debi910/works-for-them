// Finds a repair and proves it. Two ways: move to a later release of a dependency, or let the AI edit the product's own code.
// Everything happens in a separate copy of the repository, and nothing is accepted until every check in judge() passes.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), { ask, str, arr, obj } = require("./model"), { pick } = require("./own"), { node } = require("./box");

const sh = (dir, cmd, args, opt = {}) => execFileSync(cmd, args, { cwd: dir, stdio: ["pipe", "pipe", "pipe"], maxBuffer: 1 << 26, ...opt }).toString();
const probe = (file, people) => JSON.parse(node(path.dirname(file), [path.join(__dirname, "probe.js"), file], JSON.stringify(people)));
const npm = (dir, ...args) => sh(dir, "npm", [...args, "--no-audit", "--no-fund", "--ignore-scripts"]);

// Everyone the fix is checked on: the developer's setup, this customer, the cause on its own, and every other customer
function everyone(c, who, cause) {
  return { "Your own setup": c.ours, [who]: { ...c.ours, ...c.theirs }, "Only the cause": { ...c.ours, ...pick(c.theirs, cause) },
    ...Object.fromEntries(Object.entries(c.customers || {}).filter(([n]) => n !== who).map(([n, s]) => [n, { ...c.ours, ...s }])) };
}
// Compares what everyone saw before with what they see now. Code decides; there is no AI here.
function judge(before, after, { c, who, cause, screen, wrong }) {
  const people = everyone(c, who, cause), fail = [], helped = [], also = [], look = [], stayed = []; let same = 0;
  const shares = n => cause.every(k => JSON.stringify(people[n][k]) !== JSON.stringify(c.ours[k]));   // someone on our own value for part of the cause can't have this problem
  // "wrong" is every line the cause changes, and some of those may be right, such as the customer's own time zone. So a repair must remove at least one, and the rest are listed for the reviewer
  for (const n of [who, "Only the cause"]) { const on = t => t[n][screen].split("\n"), had = wrong.filter(l => on(before).includes(l)), left = had.filter(l => on(after).includes(l)); if (had.length && left.length === had.length) fail.push(`the wrong text is still on ${screen} for ${n}. The screen now says:\n${after[n][screen].slice(0, 400)}`); if (n === who) stayed.push(...left); }
  if (after[who][screen] === before[who][screen]) fail.push(`${screen} didn't change for ${who}`);
  for (const n of Object.keys(people)) for (const w of Object.keys(before[n])) {
    if (after[n][w] === before[n][w]) { same++; continue; }
    if (after[n][w].startsWith("Error:") && !before[n][w].startsWith("Error:")) fail.push(`${w} now crashes for ${n}: ${after[n][w].slice(0, 160)}`);
    else if (!shares(n)) fail.push(`${w} changed for ${n}, who never had this problem. Before:\n${before[n][w]}\nAfter:\n${after[n][w]}`);
    else if (n === who || n === "Only the cause") { if (w !== screen) also.push(`${w} for ${n}`); }
    else { helped.push(n); look.push({ n, w, a: before[n][w], b: after[n][w] }); }
  }
  return { ok: !fail.length, fail, helped: [...new Set(helped)], look, also, stayed, same, screens: Object.keys(people).length * Object.keys(before[who]).length, people: Object.keys(people).length };
}
// A second opinion from the AI. It can only stop a fix, never approve one that failed judge()
async function review(job, before, after, check) {
  const { c, screen, why, who, log } = job, role = `You check repairs to ${c.about || "an app"}. Be brief.`;
  const v = await ask(role, `Complaint: "${c.complaint}"\nMistake: ${why}\n\nThe customer's screen before the repair:\n${before[who][screen]}\n\nAfter the repair:\n${after[who][screen]}\n\nThe same screen on a setup that always worked:\n${after["Your own setup"][screen]}\n\nDates, currency and formats differ between setups and that is fine. Is the mistake gone, and does the repaired screen now agree with itself? Read names, addresses and amounts letter by letter: a damaged one, such as an email address with a space in it, means the mistake is still there.`, obj({ reasoning: str, mistake_gone: { type: "boolean" } }), log);
  if (!v) return "the AI didn't answer when asked to check the repair"; if (!v.mistake_gone) return "the mistake is still there: " + v.reasoning.slice(0, 300); if (!check.look.length) return null;
  // customers who may have the same problem changed too: compare both versions without saying which one is the repair
  const pairs = check.look.slice(0, 10).map((x, i) => ({ ...x, first: i % 2 ? x.b : x.a, second: i % 2 ? x.a : x.b }));
  const j = await ask(role, `Two versions of the app differ. One of them has this mistake for some customers: ${why} (reported as: "${c.complaint}")\n\n${pairs.map((x, i) => `Case ${i + 1}, ${x.w}, for a customer with ${Object.entries(job.people[x.n]).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(", ")}\nfirst:\n${x.first}\nsecond:\n${x.second}`).join("\n\n")}\n\nFor each case, judge by that customer's own settings which version of the screen is right.`,
    obj({ cases: arr(obj({ case: { type: "integer" }, reasoning: str, right: { type: "string", enum: ["first", "second", "both", "unsure"] } }), 10) }), log);
  if (!j) return "the AI didn't answer when asked to check the other customers";
  for (const x of j.cases) { const p = pairs[x.case - 1]; if (p && x.right === (x.case % 2 ? "first" : "second")) return `it breaks ${p.w} for ${p.n}, which was right before: ${x.reasoning.slice(0, 250)}`; }
  return null;
}
// A repair can make the screen right by cheating, such as dropping the check that said no. The AI reads the change itself for that. Again, it can only stop a fix
async function inspect({ c, why, cause, log }, edits) {
  const v = await ask(`You review code changes to ${c.about || "an app"}. Be brief.`, `Mistake: ${why}\nIt happens only when ${cause.map(k => `${k}=${JSON.stringify(c.theirs[k])}`).join(" and ")}\n\nThe change:\n${edits.map(e => `BEFORE:\n${e.find}\nAFTER:\n${e.replace}`).join("\n\n")}\n\nAnswer both questions about the change.\n1. removes_check: does it delete or skip a check that decides who or what is allowed, such as a signature, a permission, an expiry or an invitation? Comparing against the right value instead of a damaged one is not removing the check, and neither is allowing a small fixed margin.\n2. hard_coded: does it type in one customer's answer, or add the damaged value to the values the app accepts?`,
    obj({ reasoning: str, removes_check: { type: "boolean" }, hard_coded: { type: "boolean" } }), log);
  if (!v) return "the AI didn't answer when asked to read the change"; const bad = [v.removes_check && "it takes out a check", v.hard_coded && "it types in the answer"].filter(Boolean); return bad.length ? `${bad.join(" and ")}: ${v.reasoning.slice(0, 250)}` : null;
}
const number = v => v.split(".").map(Number), newer = (a, b) => { const x = number(a), y = number(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
// The nearest later release that repairs this customer and changes nothing for anyone else
async function upgrade(job) {
  const { c, dir, file, before, say, log } = job, tried = [];
  for (const dep of c.dependencies || []) {
    const now = JSON.parse(fs.readFileSync(path.join(dir, "node_modules", dep, "package.json"))).version;
    const later = [JSON.parse(sh(dir, "npm", ["view", dep, "versions", "--json"]))].flat().filter(v => /^\d+\.\d+\.\d+$/.test(v) && newer(v, now) > 0).sort(newer);
    say(`${dep} is on ${now}. ${later.length} later releases to try, nearest first.`);
    for (const v of later.slice(0, 12)) {
      npm(dir, "install", `${dep}@${v}`, "--save-exact"); const after = probe(file, job.people), check = judge(before, after, job);
      const doubt = check.ok && await review(job, before, after, check); if (doubt) { check.ok = false; check.fail.push(doubt); }
      tried.push({ what: `${dep} ${v}`, ok: check.ok, why: check.fail[0] }); say(`${dep} ${v}: ${check.ok ? "repairs it, and nobody else's screens change" : check.fail[0].split("\n")[0]}`);
      if (check.ok) return { kind: "upgrade", title: `Move ${dep} from ${now} to ${v}`, reason: `${dep} ${v} is the first release after ${now} that gets this right.`, after, check, tried };
    }
    npm(dir, "install", `${dep}@${now}`, "--save-exact");
  }
  return { tried };
}
const short = t => { t = t.replace(/\.$/, ""); return t.length <= 72 ? t : t.slice(0, 72).replace(/\s+\S*$/, ""); };
const nearest = (code, find) => { const words = t => new Set(t.match(/\w+/g) || []), f = words(find); return code.split("\n").map(l => [[...words(l)].filter(x => f.has(x)).length, l.trim()]).sort((a, b) => b[0] - a[0])[0][1]; };
function edit(dir, files, edits) {
  const code = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(dir, f), "utf8")])); if (!edits.length) throw Error("no edit given");
  for (const e of edits) {
    if (!(e.file in code)) throw Error(`${e.file} is not one of the files you may change`);
    // exact match first. Models often drop a backslash or change spacing, so then allow for that, if only one place fits
    const src = code[e.file], loose = e.find.replace(/[\b]/g, "\\b").split(/(\\+|\s+)/).map((x, i) => i % 2 ? (x[0] === "\\" ? "\\\\+" : /\n/.test(x) ? "(?:\\s|\\\\n)+" : "\\s+") : x.replace(/[.*+?^${}()|[\]]/g, "\\$&")).join("");
    const exact = e.find ? src.split(e.find).length - 1 : 0, near = !exact && e.find ? [...src.matchAll(new RegExp(loose, "g"))] : [], n = exact || near.length;
    if (n !== 1) throw Error(`the find text must match ${e.file} exactly once, and it matched ${n} times. ${n ? "Use a longer piece" : "The closest line is"}: ${nearest(src, e.find)}`);
    const doubled = !exact && /\\\\/.test(near[0][0]), text = doubled ? e.replace.replace(/[\b]/g, "\\b").replace(/\\+/g, "\\\\") : e.replace; code[e.file] = src.replace(exact ? e.find : near[0][0], () => text);
  }
  for (const f of files) fs.writeFileSync(path.join(dir, f), code[f]);
}
// The AI edits only the files the product allows. Up to five tries, each told why the last one failed
async function patch(job) {
  const { c, dir, file, before, who, cause, screen, why, say, log } = job, files = c.files || [], reads = (c.reads || []).map(f => `File ${f}, which you can read but not change:\n${fs.readFileSync(path.join(dir, f), "utf8")}`), tried = []; if (!files.length) return { tried };
  const original = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(dir, f), "utf8")])), restore = () => { for (const f of files) fs.writeFileSync(path.join(dir, f), original[f]); };
  for (let round = 0; round < 5; round++) {
    say(round ? `Try ${round + 1}: writing a different fix.` : "Reading the code and writing a fix.");
    const j = await ask(`You are a forward deployed engineer fixing ${c.about || "an app"}. Fix the root cause with the smallest change. Never special-case one customer, country or currency by name, and never make the app accept a damaged value: stop the damage where it happens. The customer must get the full, right result, not a clearer error message. Be brief.`,
      `Complaint: "${c.complaint}"\nScreen: ${screen}\nMistake: ${why}\nCause, proved by experiment: it happens only when ${cause.map(k => `${k}=${JSON.stringify(c.theirs[k])}`).join(" and ")}\n\nOur setup, correct:\n${before["Your own setup"][screen]}\n\nThe customer's setup, wrong:\n${before[who][screen]}\n\nWrong text:\n${job.wrong.join("\n")}\n\n${[...files.map(f => `File ${f}:\n${original[f]}`), ...reads].join("\n\n")}\n${tried.length ? "\nEarlier fixes that failed:\n" + tried.map(t => `${t.what}\nWhy it failed: ${t.why}`).join("\n") + "\nTry a different fix.\n" : ""}\nGive the edits. Each find must be copied exactly from the file and appear in it only once.`,
      obj({ reasoning: str, summary: str, edits: arr(obj({ file: { type: "string", enum: files }, find: str, replace: str }), 3) }), log, round ? 0.8 : 0, true);
    if (!j) break;
    try { edit(dir, files, j.edits); const after = probe(file, job.people), check = judge(before, after, job); const doubt = check.ok && (await inspect(job, j.edits) || await review(job, before, after, check)); if (doubt) { check.ok = false; check.fail.push(doubt); }
      tried.push({ what: JSON.stringify(j.edits).slice(0, 700), ok: check.ok, why: check.fail.slice(0, 3).join("; ") }); say(check.ok ? (check.look.length ? `The fix works. It also changes ${check.look.length === 1 ? "one screen" : check.look.length + " screens"} for others who seem to have the same problem.` : "The fix works, and nobody else's screens change.") : `Rejected: ${check.fail[0].split("\n")[0]}`);
      if (check.ok) return { kind: "patch", title: short(j.summary), reason: j.reasoning, edits: j.edits, after, check, tried };
    } catch (e) { tried.push({ what: JSON.stringify(j.edits).slice(0, 700), ok: false, why: e.message.slice(0, 400) }); say(`Rejected: ${e.message.split("\n")[0].slice(0, 160)}`); }
    restore();
  }
  restore(); return { tried };
}
module.exports = { inspect, edit, everyone, judge, upgrade, patch, probe, npm, sh, newer };
