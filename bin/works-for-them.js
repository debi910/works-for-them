#!/usr/bin/env node
// npx github:debi910/works-for-them my-case.js [--issue issue.md] [--fixed fixed-screens.js]
const path = require("path"), fs = require("fs"), args = process.argv.slice(2), opt = n => { const i = args.indexOf("--" + n); return i < 0 ? null : args.splice(i, 2)[1]; }, issueFile = opt("issue"), fixedFile = opt("fixed"), file = args[0];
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

Options
  --issue issue.md     save the handoff as a GitHub issue
  --fixed fixed.js     a file exporting { screens } from your fixed version, to check the fix

It uses Gemini's free tier. Put your key in GEMINI_API_KEY, or its file path in GEMINI_KEY_FILE.`); process.exit(file ? 0 : 1); }
if (!process.env.MODELS) process.env.MODELS = "gemini-3.1-flash-lite,gemini-3.5-flash-lite";
if (!process.env.GEMINI_API_KEY && !process.env.GEMINI_KEY_FILE) { console.error("Set GEMINI_API_KEY to a free key from https://aistudio.google.com/apikey first."); process.exit(1); }
const own = require("../engine/own"), box = t => t.split("\n").map(l => "    " + l).join("\n"), tty = process.stderr.isTTY;
(async () => { const c = { ...require(path.resolve(file)) }, log = []; if (fixedFile) c.fixed = require(path.resolve(fixedFile)).screens; console.log(`\n"${c.complaint}"\n`); const ks = own.differing(c); console.log(`Their setup differs from yours in ${ks.length} ways: ${ks.join(", ")}`);
  const r = await own.investigate(c, log, (n, all) => tty && process.stderr.write(`\r${n} of ${all} app runs `)); if (tty) process.stderr.write("\r" + " ".repeat(40) + "\r"); console.log(`Ran your app ${r.runs} times.\n`);
  if (!r.found) { console.log(log.some(l => l.a) ? "I couldn't find this one. A person needs to look." : "The AI didn't answer, so there is no result. Last error: " + (log.length ? log[log.length - 1].error : "none")); process.exitCode = 2; return; }
  console.log(`IT BREAKS WITH ${own.say(r.found, c.theirs)}${r.found.length > 1 ? ", only when both are on" : ""}\nScreen: ${r.screen}\nWhy: ${r.why}\n${r.wrong.length ? (r.wrong.length > 1 && !c.fixed ? "New lines: " : "Wrong text: ") + r.wrong.join(" / ") + "\n" : ""}\n  Your setup, works:\n${box(r.screens.ours)}\n\n  Your setup with only that switched on, broken:\n${box(r.screens.cause)}\n\n  Their setup with only that switched off, works:\n${box(r.screens.without)}\n`);
  console.log(r.ways.length ? `TODAY: set ${r.ways[0]} back to ${JSON.stringify(c.ours[r.ways[0]])}. On their full setup, the wrong text goes away.\n` : "TODAY: no safe workaround found among the settings they can change.\n");
  console.log("A TEST THAT FAILS UNTIL IT'S FIXED:\n" + box(r.test) + "\n"); if (issueFile) { fs.writeFileSync(issueFile, `# ${r.issue.title}\n\n${r.issue.body}\n`); console.log("Saved the handoff to " + issueFile); }
  if (c.fixed) { const x = await own.checkFix(c, c.fixed), mine = x.changed.filter(y => y.who === "this customer"), rest = x.changed.filter(y => y.who !== "this customer"); console.log(`FIX CHECK: ${x.runs} runs. For this customer, ${mine.length ? mine.map(y => y.screen).join(", ") + " changed" : "nothing changed"}. ${x.people < 2 ? "Add `customers` to the case file to check others too." : `For ${x.people - 1} other${x.people > 2 ? "s" : ""}, ${rest.length ? rest.map(y => `${y.who}: ${y.screen}`).join("; ") + " changed" : "nothing changed"}.`}`); }
})().catch(e => { console.error(e.message); process.exit(1); });
