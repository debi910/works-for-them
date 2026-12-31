#!/usr/bin/env node
// npx github:debi910/works-for-them my-case.js [--issue issue.md] [--fixed fixed-screens.js]
const path = require("path"), fs = require("fs"), args = process.argv.slice(2), flag = n => { const i = args.indexOf("--" + n); if (i >= 0) args.splice(i, 1); return i >= 0; }, ship = flag("ship"), fix = flag("fix") || ship, confirmed = flag("confirm"), opt = n => { const i = args.indexOf("--" + n); return i < 0 ? null : args.splice(i, 2)[1]; }, issueFile = opt("issue"), ticket = opt("ticket"), customer = opt("customer"), complaint = opt("say"), fixedFile = opt("fixed"), base = opt("base"), pr = opt("pr"), job = ["check", "mcp"].includes(args[0]) ? args.shift() : null, file = args[0];
if (job === "mcp") { require("../engine/serve").serve(file); return; }
if (!file || file === "--help") { console.log(`Works For Them: finds the settings that break your app for one customer.

  npx github:debi910/works-for-them my-case.js

my-case.js:
  module.exports = {
    about: "an online shop",                       // optional
    complaint: "The filter link shows no results.",
    ours:   { currency: "GBP", compact: false },   // settings where it works
    theirs: { currency: "KWD", compact: true },    // the customer's settings
    screens: { "Filter link": settings => "the text a customer sees" },   // may be async
    canChange: ["compact"],                        // optional: what a customer can change today
    customers: { Leeds: { currency: "GBP" } },     // optional: others to check a fix against
  };

To let it act, in a git repository on GitHub, add to the file:
    customers: { harbour: { currency: "KWD" } },   // everyone it must not break
    files: ["pay.js"],                             // code it may change
    dependencies: ["qs"],                          // packages it may upgrade
    canSwitch: { compact: "what they lose" },      // settings it may change on an account
    switchSetting: (customer, key, value) => {},   // how to change one

Before every release, with no key:
  check my-product.js --base main          who would see something different, and why
  check my-product.js --base main --pr 8   and say so on the pull request
As a tool for Claude and other AI apps:
  mcp my-product.js

Options
  --customer harbour --say "..."   whose complaint this is, and their words
  --fix                repair it in a separate copy and show the result, changing nothing
  --ticket 12          read the complaint from GitHub issue 12
  --ship               also switch their setting, open the pull request and write back
  --confirm            after the merge, check their setup on the live code and tell them
  --issue issue.md     save the handoff as a GitHub issue
  --fixed fixed.js     a file exporting { screens } from your fixed version, to check the fix

It uses Gemini's free tier. Put your key in GEMINI_API_KEY, or its file path in GEMINI_KEY_FILE. If you also set GROQ_API_KEY, it uses Groq when Gemini is busy.`); process.exit(file ? 0 : 1); }
if (job === "check") { const { guard, report, post } = require("../engine/guard"), files = file === "demo" ? ["clinic", "shop"].map(p => path.join(__dirname, "../demo", p, "product.js")) : [file];
  (async () => { const rs = []; for (const f of files) rs.push(await guard({ file: f, base: base || "main" })); const shown = rs.filter(r => r.hits.length), text = (shown.length ? shown : rs.slice(0, 1)).map(report).join("\n\n"); console.log(text); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n");
    if (pr) try { console.log("\nSaid so on the pull request: " + (await post(require("../engine/github").repo(process.cwd()), pr, text)).html_url); } catch (e) { console.log("\nCouldn't comment on the pull request: " + e.message); }
    if (rs.some(r => r.hits.some(h => h.crash))) process.exitCode = 1; })().catch(e => { console.error(e.message); process.exit(1); }); return; }
if (!confirmed && !process.env.GEMINI_API_KEY && !process.env.GEMINI_KEY_FILE && !process.env.GROQ_API_KEY) { console.error("Set GEMINI_API_KEY to a free key from https://aistudio.google.com/apikey first."); process.exit(1); }
const { act, confirm, field } = require("../engine/act"), github = require("../engine/github");
// "demo" picks the product that the customer in the GitHub issue belongs to
const product = async () => { if (file !== "demo") return file; const who = field((await github.issue(github.repo(process.cwd()), ticket)).body, "Which customer").toLowerCase(), at = k => path.join(__dirname, "../demo", k, "product.js"); return at(["shop", "office"].find(k => Object.hasOwn(require(at(k)).customers, who)) || "clinic"); };
if (confirmed) { product().then(f => confirm({ file: f, ticket })).then(r => { console.log(r.ok ? "Works on the live code. Told them: " + r.url : "Still broken. Told them: " + r.url); process.exitCode = r.ok ? 0 : 1; }).catch(e => { console.error(e.message); process.exit(1); }); return; }
if (fix) { const T = { listen: "LISTEN", copy: "COPY THEIR SETUP", find: "FIND THE CAUSE", protect: "PROTECT THE CUSTOMER", repair: "REPAIR IT", prove: "PROVE IT", ship: "SHIP IT", reply: "WRITE BACK" };
  product().then(f => act({ file: f, ticket, customer, complaint, ship, step: s => console.log("\n" + T[s]), say: t => console.log("  " + t.replace(/\n/g, "\n  ")) })).then(o => { if (o.fix && !ship) console.log("\n" + o.fix.diff); if (process.env.SAVE_RUN) fs.writeFileSync(process.env.SAVE_RUN, JSON.stringify(o, null, 1)); process.exitCode = o.fix && !o.fix.rejected ? 0 : 2; }).catch(e => { console.error(e.message); process.exit(1); }); return; }
const own = require("../engine/own"), box = t => t.split("\n").map(l => "    " + l).join("\n"), tty = process.stderr.isTTY;
(async () => { const c = { ...require(path.resolve(file)) }, log = []; if (fixedFile) c.fixed = require(path.resolve(fixedFile)).screens; console.log(`\n"${c.complaint}"\n`); const ks = own.differing(c); console.log(`Their setup differs from yours in ${ks.length} ways: ${ks.join(", ")}`);
  const r = await own.investigate(c, log, (n, all) => tty && process.stderr.write(`\r${n} of ${all} app runs `)); if (tty) process.stderr.write("\r" + " ".repeat(40) + "\r"); console.log(`Ran your app ${r.runs} times.\n`);
  if (!r.found) { console.log(log.some(l => l.a) ? "I couldn't find this one. A person needs to look." : "The AI didn't answer, so there is no result. Last error: " + (log.length ? log[log.length - 1].error : "none")); process.exitCode = 2; return; }
  console.log(`IT BREAKS WITH ${own.say(r.found, c.theirs)}${r.found.length > 1 ? ", only when both are on" : ""}\nScreen: ${r.screen}\nWhy: ${r.why}\n${r.wrong.length ? (r.wrong.length > 1 && !c.fixed ? "New lines: " : "Wrong text: ") + r.wrong.join(" / ") + "\n" : ""}\n  Your setup, works:\n${box(r.screens.ours)}\n\n  Your setup with only that switched on, broken:\n${box(r.screens.cause)}\n\n  Their setup with only that switched off, works:\n${box(r.screens.without)}\n`);
  console.log(r.ways.length ? `TODAY: set ${r.ways[0]} back to ${JSON.stringify(c.ours[r.ways[0]])}. On their full setup, the wrong text goes away.\n` : "TODAY: no safe workaround found among the settings they can change.\n");
  console.log("A TEST THAT FAILS UNTIL IT'S FIXED:\n" + box(r.test) + "\n"); if (issueFile) { fs.writeFileSync(issueFile, `# ${r.issue.title}\n\n${r.issue.body}\n`); console.log("Saved the handoff to " + issueFile); }
  if (c.fixed) { const x = await own.checkFix(c, c.fixed), mine = x.changed.filter(y => y.who === "this customer"), rest = x.changed.filter(y => y.who !== "this customer"); console.log(`FIX CHECK: ${x.runs} runs. For this customer, ${mine.length ? mine.map(y => y.screen).join(", ") + " changed" : "nothing changed"}. ${x.people < 2 ? "Add `customers` to the case file to check others too." : `For ${x.people - 1} other${x.people > 2 ? "s" : ""}, ${rest.length ? rest.map(y => `${y.who}: ${y.screen}`).join("; ") + " changed" : "nothing changed"}.`}`); }
})().catch(e => { console.error(e.message); process.exit(1); });
