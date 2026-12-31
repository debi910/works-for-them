// The whole job, done rather than reported: find the cause, protect the customer, repair the product, prove it for everyone, open the pull request, and write back.
const fs = require("fs"), os = require("os"), path = require("path"), own = require("./own"), github = require("./github"), { everyone, upgrade, patch, probe, npm, sh } = require("./fix"), { open } = require("./connect"), { node } = require("./box");
const FOOT = "\n\n---\n_Written by [Works For Them](https://github.com/debi910/works-for-them), an AI forward deployed engineer. A person decides whether to merge._";
const block = t => "```\n" + t + "\n```", low = t => t[0].toLowerCase() + t.slice(1), words = c => Object.assign((ks, env) => ks.map(k => { const id = `${k}=${own.show(env[k])}`; return (c.words || {})[id] || (c.words || {})[k] || id; }).join(" and "), { screen: w => (c.words || {})[w] || w }), pretty = n => n.split(/[_-]/).map(x => x[0].toUpperCase() + x.slice(1)).join(" ");
// "### Which customer?\n\nkuwait_physio" as written by GitHub's issue form
// The reply says sorry, shows the mistake, and says what to do today. Code fills it in, because replies the AI wrote failed our test
function reply(out, screen) {
  const f = out.fix && !out.fix.rejected ? out.fix : null, p = out.protected, was = f ? f.before.theirs.split("\n") : [], now = f ? f.after.theirs.split("\n") : [], gone = was.filter(l => !now.includes(l)), come = now.filter(l => !was.includes(l)), line = l => `"${l.trim()}"`;
  return [`Hi, we're sorry about this. The fault is in our product, not in anything you did. We copied your setup and saw the same thing: ${low(screen)} goes wrong with ${out.because.replace(/\btheir\b/g, "your")}.`,
    gone.length && gone.length === come.length ? `You see ${line(gone.at(-1))}. It should say ${line(come.at(-1))}.` : "",
    p && p.setting ? `**Today:** we've switched one setting on your account, so it should work again now.${p.cost ? " " + p.cost : ""}` : p ? `**Today:** until the fix is live, please ${p.ask}.` : "**Today:** we don't have a safe way round it yet, so please don't rely on that screen until you hear from us.",
    "If this has already cost you money or time, tell us here. A person will help you put it right.",
    f ? `**Next:** we've written a fix and tested it on your setup and ${f.check.people - 3} other customers'. ${out.pr ? `A person is checking it now (#${out.prNumber}), and` : "A person will check it, and"} we'll write again when it's live.` : "**Next:** we haven't got a safe fix yet, so a person on the team is taking it from here."].filter(Boolean).join("\n\n"); }
const field = (body, name) => ((body || "").split(/^### /m).find(s => s.startsWith(name)) || "").split("\n").slice(1).join("\n").split(/^---$/m)[0].trim();   // stop at a rule, where signatures start

async function act(job) { const product = { ...require(path.resolve(job.file)) }, apps = await open(product.connect); try { if (typeof product.customers === "function") product.customers = await product.customers(apps); return await work({ ...job, product, apps }); } finally { await apps.close(); } }
async function work({ product, apps, file, customer, complaint, ticket, ship = false, say = () => {}, step = () => {} }) {
  const root = sh(path.dirname(path.resolve(file)), "git", ["rev-parse", "--show-toplevel"]).trim(), rel = path.relative(root, path.resolve(file)), home = sh(root, "git", ["rev-parse", "--abbrev-ref", "HEAD"]).trim(), repo = ticket || ship ? github.repo(root) : null, log = [], out = { started: new Date().toISOString(), repo, ticket };
  // 1. listen
  step("listen"); if (ticket) { const i = await github.issue(repo, ticket); complaint = field(i.body, "What went wrong") || i.body; customer = customer || field(i.body, "Which customer"); out.ticketUrl = i.html_url; }
  const tell = async (kind, text, url) => { if (ship && product.tell) try { await product.tell({ kind, customer, text, url }, apps); } catch (e) { say(`Couldn't tell your other apps: ${e.message}`); } };
  const theirs = product.theirs || (product.customers || {})[customer]; complaint = complaint || product.complaint;
  if (!theirs) throw Error(`I don't know the customer "${customer}". Known: ${Object.keys(product.customers || {}).join(", ")}`); if (!complaint) throw Error("There is no complaint to work on.");
  const who = customer || "This customer", c = { ...product, complaint, theirs, canChange: [...Object.keys(product.canSwitch || {}), ...Object.keys(product.canAsk || {})] }, name = words(c); Object.assign(out, { customer: who, complaint }); say(`${pretty(who)}: "${complaint}"`);
  if (complaint.split(/\s+/).length < 4) { say("That isn't enough to go on, so I'm asking what they saw."); out.found = null; out.reply = "Hi, thanks for telling us. What did you see on the screen, and what did you expect to see instead?"; if (ticket && ship) await github.comment(repo, ticket, out.reply + FOOT); return Object.assign(out, { log }); }
  // 2. copy their setup, 3. find the cause
  step("copy"); const ks = own.differing(c); say(`Their setup differs from ours in ${ks.length} ways: ${ks.join(", ")}.`);
  step("find"); const r = await own.investigate(c, log); out.runs = r.runs; if (!r.found) { say("I couldn't find the cause, so I'm not touching anything."); out.found = null; if (ticket && ship) await github.comment(repo, ticket, `I ran the product ${r.runs} times with your settings and couldn't prove what causes this, so I haven't changed anything. A person on the team will take it from here.${FOOT}`); return Object.assign(out, { log }); }
  const w = r.screen, cause = r.found, because = name(cause, theirs); Object.assign(out, { found: cause, screen: w, why: r.why, wrong: r.wrong, because }); say(`Found it after ${r.runs} runs: ${name.screen(w)} breaks with ${because}${cause.length > 1 ? ", only when both are on" : ""}.`);
  // 4. protect the customer now: change a setting on their account if the product lets us, or ask them
  step("protect"); const slug = `${who}-${cause.join("-")}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"), ask = r.ways.find(k => (c.canAsk || {})[k]), flip = r.ways.find(k => (c.canSwitch || {})[k]);   // only ways round it that made the wrong text go away
  if (flip && c.switchSetting) { out.protected = { setting: flip, from: theirs[flip], to: c.ours[flip], cost: c.canSwitch[flip] };
    if (ship) { await c.switchSetting(who, flip, c.ours[flip], apps); sh(root, "git", ["add", "-A", path.dirname(rel)]); out.protected.live = !sh(root, "git", ["status", "--porcelain", path.dirname(rel)]).trim();   // nothing to commit: the setting lives in another app, such as a database
      if (!out.protected.live) { sh(root, "git", ["commit", "-qm", `Switch ${flip} to ${own.show(c.ours[flip])} for ${who} until the fix is live${ticket ? `\n\nFor #${ticket}` : ""}`]); sh(root, "git", ["push", "-q", "origin", home]); out.protected.commit = sh(root, "git", ["rev-parse", "HEAD"]).trim(); } await tell("switched", `${pretty(who)}: switched ${flip} to ${own.show(c.ours[flip])} so they can work today.`, out.ticketUrl); }
    say(`${ship ? "Switched" : "Would switch"} ${flip} to ${own.show(c.ours[flip])} on their account. We tested that on their setup and the mistake goes away.`); }
  else if (ask) { out.protected = { ask: c.canAsk[ask] }; say(`Their own way round it: ${c.canAsk[ask]}.`); } else say("There's no safe setting to change, so they have to wait for the fix.");
  // 5. repair, in a separate copy of the repository
  step("repair"); const copy = fs.mkdtempSync(path.join(os.tmpdir(), "engineer-")); sh(root, "git", ["worktree", "add", "-q", "--detach", copy, "HEAD"]);
  try {
    const place = path.join(copy, rel), dir = path.dirname(place); if (c.dependencies) npm(dir, "install");
    const people = everyone(c, who, cause), job = { c, who, cause, screen: w, why: r.why, wrong: r.wrong, dir, file: place, people, before: probe(place, people), say, log };
    let fix = await upgrade(job); if (!fix.kind) { const p = await patch(job); fix = { ...p, tried: [...fix.tried, ...p.tried] }; } out.tried = fix.tried;
    if (!fix.kind) { say(fix.tried.length ? "None of my repairs passed every check, so I'm handing this to a person." : "The AI didn't give me a repair to try, so I'm handing this to a person."); out.fix = null; }
    else { // 6. prove it: a new test that fails on today's code and passes on the repaired code
      step("prove"); const good = fix.after["Only the cause"][w].split("\n"), was = job.before["Only the cause"][w].split("\n"), gone = was.filter(l => l.trim() && !good.includes(l)), now = good.filter(l => l.trim() && !was.includes(l)), testFile = path.join(dir, "regressions", slug + ".test.js"), js = x => JSON.stringify(x);
      const test = `// ${who} said: ${js(complaint)}\nconst test = require("node:test"), assert = require("node:assert"), { ours, screens } = require("../${path.basename(rel)}");\ntest(${js(`${name.screen(w)} is right with ${because}`)}, async () => {\n  const text = await screens[${js(w)}]({ ...ours, ${cause.map(k => `${k}: ${js(theirs[k])}`).join(", ")} });\n${gone.map(l => `  assert.ok(!text.includes(${js(l)}));`).join("\n")}\n${now.map(l => `  assert.ok(text.includes(${js(l)}));`).join("\n")}\n});\n`;
      fs.mkdirSync(path.dirname(testFile), { recursive: true }); fs.writeFileSync(testFile, test); const passes = () => { try { node(dir, ["--test", testFile]); return true; } catch { return false; } };
      const after = passes(), diff = sh(copy, "git", ["diff", "--", path.dirname(rel)]); fs.mkdirSync(path.join(path.dirname(path.resolve(file)), "regressions"), { recursive: true }); const today = path.join(path.dirname(path.resolve(file)), "regressions", slug + ".test.js"), had = fs.existsSync(today); if (!had) fs.writeFileSync(today, test); const before = (() => { try { node(path.dirname(path.resolve(file)), ["--test", today]); return true; } catch { return false; } })(); if (!had) fs.rmSync(today); try { fs.rmdirSync(path.dirname(today)); } catch {}
      let theirTests = null; if (c.test) try { sh(dir, "sh", ["-c", c.test]); theirTests = true; } catch { theirTests = false; }
      say(`The new test ${before ? "passes" : "fails"} on today's code and ${after ? "passes" : "fails"} with the fix.`); say(`Checked ${fix.check.screens} screens for ${fix.check.people} setups: ${fix.check.same} are exactly the same as before.`);
      out.fix = { kind: fix.kind, title: fix.title, reason: fix.reason, edits: fix.edits, diff, check: { ...fix.check, fail: undefined }, test, testBefore: before, testAfter: after, before: { theirs: job.before[who][w], cause: job.before["Only the cause"][w] }, after: { theirs: fix.after[who][w], cause: fix.after["Only the cause"][w] } };
      if (before || !after || theirTests === false) { say("The tests don't agree with the fix, so I'm handing this to a person."); out.fix.rejected = true; }
      else if (ship) { // 7. ship it as a pull request. A person merges
        step("ship"); if (out.protected && out.protected.setting) { if (out.protected.live) fs.writeFileSync(testFile.replace(".test.js", ".restore.json"), JSON.stringify({ customer: who, setting: flip, value: theirs[flip] }) + "\n"); else await require(place).switchSetting(who, flip, theirs[flip], apps); }
        const branch = `engineer/${slug}${ticket ? "-" + ticket : ""}`; sh(copy, "git", ["checkout", "-q", "-B", branch]); sh(copy, "git", ["add", "-A", path.dirname(rel)]); sh(copy, "git", ["commit", "-qm", `${fix.title}\n\n${pretty(who)}: ${name.screen(w)} breaks with ${because}.${ticket ? `\nFixes #${ticket}` : ""}`]); sh(copy, "git", ["push", "-q", "-f", "origin", branch]);
        const k = fix.check, pr = await github.pull(repo, { title: fix.title, head: branch, base: home, body: `${ticket ? `Fixes #${ticket}. ` : ""}${pretty(who)} said: "${complaint}"

**Cause:** ${name.screen(w)} breaks with ${because}${cause.length > 1 ? ", only when both are on" : ""}. I ran the product ${r.runs} times to prove it.

**Fix:** ${fix.reason}

| Check | Result |
|---|---|
| Their screen | ${k.stayed && k.stayed.length ? `The mistake is gone. These lines also differ from ours and stayed. Are they right? ${k.stayed.map(l => "`" + l + "`").join(", ")}` : "The wrong text is gone"} |
| New test in \`${path.join(path.dirname(rel), "regressions")}\` | Fails without the fix, passes with it |
| ${k.people} setups, ${k.screens} screens | ${k.same} exactly the same, ${k.screens - k.same} changed |
| Customers who never had this problem | No screens changed |${k.helped.length ? `\n| **Please look at these** | Their screens changed too, probably because they had the same problem: ${k.look.map(x => `${name.screen(x.w)} for ${pretty(x.n)}`).join(", ")} |` : ""}${out.protected && out.protected.setting ? `\n\nMerging this also puts \`${flip}\` back on for ${pretty(who)}, which I switched off today.` : ""}

**Before, on their setup**
${block(job.before[who][w])}

**After**
${block(fix.after[who][w])}${FOOT}` }); out.pr = pr.html_url; out.prNumber = pr.number; say(`Opened a pull request: ${pr.html_url}`); await tell("pull request", `${pretty(who)}: a fix is ready for you to check. ${fix.title}`, pr.html_url);
        // others with the same problem hear about it before they have to complain
        out.warned = []; const waiting = ticket ? await github.labelled(repo, "heads-up") : []; for (const n of k.helped) { const seen = k.look.filter(x => x.n === n), change = seen[0], was = change.a.split("\n").filter(l => !change.b.split("\n").includes(l)), now = change.b.split("\n").filter(l => !change.a.split("\n").includes(l)), mark = `Same problem as #${ticket}`;
          const text = `Hi ${pretty(n)}. We found a problem that affects you too: ${low(name.screen(change.w))} goes wrong on your setup. You see "${was[0] || ""}" and it should say "${now[0] || ""}". A fix is being checked now (#${pr.number}). You don't need to do anything, and we'll write here when it's live.`;
          if (ticket && !waiting.some(i => i.body.includes(mark + ".") && field(i.body, "Which customer") === n)) { const h = await github.open(repo, `Heads-up for ${pretty(n)}: ${low(name.screen(change.w))}`, `${text}\n\n### Which customer?\n\n${n}\n\n---\n${mark}.${FOOT.replace("\n\n---", "")}`, ["heads-up"]); out.warned.push({ customer: n, url: h.html_url }); say(`Warned ${pretty(n)}, who has the same problem and hasn't complained yet: ${h.html_url}`); }
          await tell("warned", text); } } } }
  finally { sh(root, "git", ["worktree", "remove", "--force", copy]); }
  // 8. write back to the customer
  step("reply"); const earlier = ticket && ship && !(out.fix && !out.fix.rejected) && await github.fixFor(repo, ticket); if (earlier) { say(`An earlier run already opened a pull request for this ticket, so I'm leaving that and the reply as they are: ${earlier.html_url}`); out.pr = earlier.html_url; return Object.assign(out, { log }); }
  out.reply = reply(out, name.screen(w));
  if (ticket && ship) { const mine = (await github.comments(repo, ticket)).find(x => /^Hi, (thanks for telling us|we're sorry about this)\. .*We copied/.test(x.body) && x.body.includes(FOOT.trim())), m = await (mine ? github.edit(repo, mine.id, out.reply + FOOT) : github.comment(repo, ticket, out.reply + FOOT)); out.replyUrl = m.html_url; say(`Wrote back to them: ${m.html_url}`); await tell("replied", out.reply, m.html_url); } else say("Reply ready:\n" + out.reply);
  out.calls = log.filter(l => l.a).length; out.finished = new Date().toISOString(); return Object.assign(out, { log }); }

// After the merge: run their setup on the live code, and tell them only if it really works
async function confirm({ file, ticket }) { const root = path.dirname(path.resolve(file)), repo = github.repo(root), i = await github.issue(repo, ticket), who = field(i.body, "Which customer"), dir = path.join(root, "regressions"), test = fs.readdirSync(dir).find(f => f.startsWith(who.toLowerCase().replace(/[^a-z0-9]+/g, "-")));
  if (!test) throw Error("I can't find the test for " + who); let ok = true; try { node(root, ["--test", path.join(dir, test)]); } catch { ok = false; }
  // put back a setting we switched in another app, and tell everyone we warned
  const back = path.join(dir, test.replace(".test.js", ".restore.json")), product = require(path.resolve(file)); if (ok && fs.existsSync(back)) { const { customer, setting, value } = JSON.parse(fs.readFileSync(back)), apps = await open(product.connect); try { await product.switchSetting(customer, setting, value, apps); } finally { await apps.close(); } }
  if (ok) for (const h of await github.labelled(repo, "heads-up")) if (h.body.includes(`Same problem as #${ticket}.`)) { await github.comment(repo, h.number, `The fix is live, so this should look right now. Tell us here if it doesn't.${FOOT}`); await github.close(repo, h.number); }
  const m = await github.comment(repo, ticket, (ok ? "The fix is live. We ran your setup on the live version and it works. Please try it again, and tell us here if anything still looks wrong." : "The fix was merged, but your setup still fails on the live version. A person on the team is looking at it now.") + FOOT); return { ok, url: m.html_url }; }
module.exports = { act, confirm, field, reply };
