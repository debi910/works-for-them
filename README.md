# Works For Them

**An AI forward deployed engineer for the customer who says "it doesn't work for us".** It reads the ticket, copies their setup, proves which settings break the product, protects the customer today, drafts a fix with a test, checks it for every customer and opens the pull request. You decide whether to merge. After that, it checks every change you make for every customer.

![The first screen: the engineer has fixed the payment in Kuwait and opened a pull request](media/home.png)

A receptionist in Kuwait charges 80 dinars and only 8 leaves the card. Support tries the same payment and it works. The bug needs two things together: Kuwaiti dinars and a weak connection. Neither one alone shows it.

## For judges

Open the [live page](https://debi910.github.io/works-for-them/). It needs no key and no sign-in. The first screen replays the engineer working two real tickets in under a minute, with the faulty and the fixed product both running in your browser. Press **Merge the fix** at the end.

The best proof that it acts is on GitHub. We filed [ticket #6](https://github.com/debi910/works-for-them/issues/6) and added the label "send the engineer". [GitHub started it](https://github.com/debi910/works-for-them/actions/runs/52886212118), and 27 seconds after the label it had opened [pull request #7](https://github.com/debi910/works-for-them/pull/7) and replied to the customer. The pull request also points out a second clinic with the same problem.

**File your own ticket.** On the page, under "Everyday problems", send one of eight complaints, or pick any of our 22 invented customers, look at their screens and write your own. The engineer answers on GitHub. Our last tickets took from half a minute to two minutes, and longer when the free AI is busy. You need a GitHub account but no key. There's a limit of 40 tickets a day and 5 per person, so the free AI lasts.

Our own trials are public, good and bad. [#15](https://github.com/debi910/works-for-them/issues/15) found why 1,900 contacts were missing and drafted a proper repair. [#16](https://github.com/debi910/works-for-them/issues/16) found the right cause, but its draft "repaired" the invitation by removing the check, so we added a step that throws such repairs away. [#14](https://github.com/debi910/works-for-them/issues/14) gave up, because one free model misread the client count. [#11](https://github.com/debi910/works-for-them/issues/11) got half the cause and a repair that goes further than it should. That's why a person reviews every draft.

[Pull request #8](https://github.com/debi910/works-for-them/pull/8) shows the release check. It is a one-line tidy-up that looks the same on our own setup, and the engineer names the two customers whose calendar it breaks. You can try five changes like it on the front page, where each shop on the street is a customer.

On the [Look inside](https://debi910.github.io/works-for-them/docs/inside.html) page, **Send the engineer** runs the experiments step by step. They run in your browser, except for 5 of the 15 real bugs, which use screens saved from real runs.

Then press **Try your own setup**. It copies the time zone, language and clock from your browser and shows which of 14 real bugs would hit you. On a computer in India, one breaks a payments export today. In New York, four start in March 2027.

To check it yourself, with Node 22 and Google Chrome:

```bash
npm ci
npm test     # expected: "# pass 46" and "# fail 0", in about a minute
npm start    # prints a local address for the page
```

If Chrome is somewhere unusual, set `CHROME=/path/to/chrome`.

## Run it on your own app

It works with any JavaScript app that can show a screen for the settings you give it. Write a small file:

```js
// my-case.js
module.exports = {
  about: "an online shop",
  complaint: "I tick two colours and nothing matches.",
  ours:   { comma: false, allowDots: false },    // settings where it works
  theirs: { comma: true,  allowDots: true },     // the customer's settings
  screens: {                                     // settings in, the customer's text out. It may be async.
    "Search page": settings => renderSearch(settings),
  },
};
```

Then run one command. It needs Node 22 and a [free Gemini key](https://aistudio.google.com/apikey).

```bash
export GEMINI_API_KEY=your-key        # PowerShell: $env:GEMINI_API_KEY="your-key"
npx github:debi910/works-for-them my-case.js --issue issue.md
```

It prints the cause, the proof and a failing test, and saves a GitHub issue. Add `--fixed fixed.js`, a file that exports `{ screens }` from your repaired version, and it checks the fix as well. List other customers under `customers` to check them too. The screen text you return is sent to Google's Gemini, so use test data. `examples/` has six real case files.

## Let it act

With `--ship` in a GitHub repository, it does the rest of the job too. Add these to the file:

```js
  customers: { harbour: { comma: true } },       // everyone it must not break
  files: ["search.js"],                          // code it may change
  dependencies: ["qs"],                          // packages it may upgrade
  canSwitch: { comma: "longer links" },          // settings it may change on an account, and what they lose
  switchSetting: (customer, key, value) => {},   // how to change one
```

```bash
npx github:debi910/works-for-them my-product.js --ticket 12 --ship
```

Use `--fix` instead to see the repair without changing anything. To have GitHub start it whenever someone adds a label, copy `.github/workflows/engineer.yml` and the issue form next to it, and change the last command. We've run this label on the clinic and the shop in `demo/`. The engineer has also answered live tickets and drafted repairs for the sales app there. It hasn't run on anyone else's product yet.

## Check every change for every customer

```bash
npx github:debi910/works-for-them check my-product.js --base main
```

It runs the old and the new code with each customer's settings, lists everyone who would see something different, and names the settings behind it. It needs no key, because there's no AI in it. For our clinic that's 12 customers, 10 screens and 1,700 runs in about 3 seconds. `.github/workflows/release-check.yml` does it on every pull request.

It can't tell a break from an improvement. It shows what changes for whom, and flags the changes you wouldn't see on your own setup.

## Connect your other apps

The product file can use any app that speaks [MCP](https://modelcontextprotocol.io), such as a database, Sentry, Linear or Slack:

```js
  connect: {
    database: { command: "npx", args: ["-y", "@bytebase/dbhub@2.9.0"], env: { DSN: "$DATABASE_URL" } },
    sentry: { url: "https://mcp.sentry.dev/mcp", token: "SENTRY_TOKEN" },   // the name of a secret, never the secret
  },
  customers: async ({ database }) => { /* read their real settings */ },
  switchSetting: async (customer, key, value, { database }) => { /* change one, put back after the merge */ },
  tell: async ({ kind, customer, text, url }, apps) => { /* pass on what the engineer did */ },
```

`demo/shop/connected.js` is a working example on Postgres. We tested that, one hosted-style server and GitHub. We haven't tried Sentry, Linear or Slack. The AI never sees these connections, so a ticket can't talk it into using one.

## Let Claude use it

Claude can write code for you. This tells it who that code breaks.

```bash
claude mcp add engineer -- npx github:debi910/works-for-them mcp my-product.js
```

It gets four tools: `who_breaks`, `find_cause`, `see_screen` and `list_customers`. Any app that speaks MCP can use them. Claude Code connects to it, and our tests call each tool except `find_cause` through MCP. We haven't measured how much it helps Claude.

## How it works

| Step | Who does it | What it really does |
|---|---|---|
| Listen | AI | Reads the GitHub issue. If it says too little, asks what they saw |
| Copy their setup | Code | Lists every setting that differs |
| Find the cause | AI and code | Runs every screen with each setting alone and in pairs, then proves the suspect |
| Protect the customer | Code | Switches one allowed setting on their account and commits it, or tells them the way round it |
| Repair the product | AI and code | Tries later releases of a package, or edits the code in a separate copy |
| Prove it | Code | Writes a test that must fail before and pass after, and compares every screen for every customer |
| Open the pull request | Code | Cause, proof, before and after, and what to look at twice |
| Write back | Code | Replies on the ticket. After the merge, runs their setup on the live code and replies again |
| Warn the others | Code | Opens a heads-up for each customer who has the same problem and hasn't complained |
| Decide | You | Nothing merges by itself |
| Guard | Code | Checks every later change for every customer |

```mermaid
flowchart LR
  A[Complaint] --> B[Code: copy the setup]
  B --> C[Code: run every screen with each setting, alone and in pairs]
  C --> D[AI: name the change a person would call wrong]
  D --> E[Code: switch only the suspect on, then only the suspect off]
  E --> F{AI: does the mistake follow the suspect?}
  F -- yes --> G[Code: cause, four-screen proof, failing test, GitHub issue]
  G --> W[Code: a way round it, if one was tested]
  G --> X[AI: write a repair, in a separate copy]
  X --> Y{Code: every screen, every customer. Did it only change what was broken?}
  Y -- no, up to five tries --> X
  Y -- yes --> Z[Code: new test, pull request, reply]
  Z --> M[A person merges]
  F -- one setting is needed but not enough --> H[Code: try each partner setting]
  H --> G
  F -- no --> D
  D -- two attempts used --> I[Say so and pass it to a person]
```

[ARCHITECTURE.md](ARCHITECTURE.md) covers the design, and what happens when the AI is wrong.

The AI reads and judges. Code runs the experiments: the suspect settings alone, and their full setup without them. The AI then says whether the mistake is on each of those screens, and code rejects an answer that contradicts itself or changes nothing. When it adds a second setting, that pair isn't checked again. So "proved" can still be wrong, as it was once in 15.

| Part | File |
|---|---|
| Agent: experiments, suspect, self-check, second setting | `engine/agent.js` |
| Loads each faulty or fixed app, and works out the true cause for scoring | `engine/lab.js` |
| Works a ticket from start to finish | `engine/act.js` |
| Writes a repair, and rejects it if it touches anyone else | `engine/fix.js` |
| Compares two versions for every customer, with no AI | `engine/compare.js`, `engine/guard.js` |
| Connects to other apps, and lets Claude call the engineer | `engine/connect.js`, `engine/serve.js` |
| Issues, pull requests and replies | `engine/github.js`, `.github/workflows/engineer.yml` |
| Answers a ticket from anyone, in a locked container | `engine/live.js`, `engine/box.js`, `.github/workflows/live.yml` |
| Workaround, handoff issue and fix check on the page (no AI) | `engine/after.js` |
| Reads dates, times and amounts in any language | `engine/read.js` |
| Runs it on any app, from a case file | `engine/own.js`, `bin/works-for-them.js` |
| Free model calls | `engine/model.js` (page: `site/model.js`) |
| The page | `site/`, built into `docs/` by `build.js` |

**Model:** Gemini 3.1 Flash-Lite and 3.5 Flash-Lite on the free tier. When both have used up their free day, it falls back to four larger Gemini Flash models with a small free limit, then to Gemma 4. If you also set `GROQ_API_KEY`, it goes on to three open models on Groq's free tier (gpt-oss-120b, Qwen 3.8 27B and gpt-oss-20b) when Google's are busy or used up. Repairs need a bigger model, so gpt-oss-120b writes those first when there's a Groq key, then the larger Gemini models. Of the results below, only the second and third runs under "Everyday problems" used Groq. Ticket #6 ran on Gemma. The two real-bug tests below ran on Flash-Lite, and the bug that isn't fixed yet ran on Gemma. The page replays the model's recorded answers. A test confirms that each one was given for exactly the experiments the code produces. You can paste your own Gemini key to run it live: it stays in the tab and goes only to Google.

## Results

15 real, public bugs. The pass mark was committed before the single run (`eval/preregistration_real.json`).

| | Right | Wrong | No answer |
|---|---|---|---|
| **Works For Them** | **11** | **1** | 3 |
| Same AI, same screens, no experiments | 8 | 7 | 0 |
| Script, no AI | 2 | 12 | 1 |

It passed with nothing to spare: the mark was at least 10 right, at most 1 wrong, and 3 more right than the next best. Fifteen bugs is a small sample. For 4 of them (r05, r08, r10 and r14) no release note names the fix, so the link to the issue rests on release dates, changelogs and reproduction. The model may also have seen these public issues in training, which is why we compare it with the same model without experiments.

On bugs invented by an AI helper, the first version failed its test (1 right, 3 wrong, then stopped). The reworked agent got 11 of 12 right and none wrong, then 8 of 12 right and 2 wrong on a later set of 12. Every run is in `eval/`.

### Outside the clinic

We ran the same agent on six real bugs in tools that have nothing to do with clinics, through the case file above. The pass mark, at least 5 right and none wrong, was committed before the single run (`eval/preregistration_own_apps.json`).

| Tool | Cause | Works For Them | Same AI, no experiments |
|---|---|---|---|
| [csv-stringify 6.8.3](https://github.com/adaltas/node-csv/issues/510) | `escape_formulas` | Right | Right |
| [prettier 3.1.0](https://github.com/prettier/prettier/pull/15662) | `useTabs` | Right | Wrong |
| [papaparse 5.5.3](https://github.com/mholt/PapaParse/issues/1068) | `quoteChar` | Right | Wrong |
| [js-yaml 5.5.0](https://github.com/nodeca/js-yaml/issues/815) | `sortKeys` | Right | Right |
| [qs 6.16.0](https://github.com/ljharb/qs/pull/630) | `comma` + `interpretNumericEntities` | Right | Wrong |
| [js-yaml 3.13.1](https://github.com/nodeca/js-yaml/issues/526) | `condenseFlow` + `flowLevel` | Right | Wrong |

Claude built the agent and also chose these six and wrote their complaints, so this shows that it carries over, not how often it's right.

Answers can change between runs, so we then ran each bug five more times: 29 of 30 right and 1 wrong. In 3 of those 29, a check in code dropped a setting the AI had wrongly added. We wrote that check after seeing the mistake in a trial run. The one wrong answer named half of a two-setting cause, so we added a second check, and that bug then came out right five times out of five.

### Everyday problems

We also built a sales app for businesses with five faults that software companies write help pages about. The app and its customers are invented. The faults run in the real jsonwebtoken 9.0.3, csv-parse 7.0.3 and Node, in `demo/office`.

| The customer says | Cause | How common |
|---|---|---|
| Nobody here can sign in | Company sign-in, and their server's clock is 40 seconds ahead | [Atlassian](https://support.atlassian.com/atlassian-knowledge-base/kb/sso-saml-login-fails-with-received-invalid-saml-response-timing-issues-please-check-your-clock-settings-server-and-data-center/) has a page on sign-ins refused because of clocks |
| Your app won't import our Excel file | German Excel separates columns with semicolons | [Affinity](https://support.affinity.co/s/article/Troubleshooting-CSV-file-formats) explains it to its customers |
| Orders from our shop never arrive | The signature is checked on rewritten text, and Python writes it differently | [Stripe](https://docs.stripe.com/webhooks/signature) lists it under signature errors |
| We have 2,400 contacts and you show 500 | A long list on a plan with a low request limit | [Virtuous](https://docs.virtuous.org/crm/rate-limits) tells developers to wait and try again |
| The invite link says it isn't for us | A plus sign in the address turns into a space | [HubSpot](https://community.hubspot.com/t5/CMS-Development/URL-Encoding-issue-on-custom-url-with-email/m-p/258675) users reported it |

We wrote down the causes and a pass mark first (`eval/preregistration_office.json`): at least 4 causes and 3 repairs right, none wrong or harmful.

| | Causes right | Repairs right |
|---|---|---|
| First run | 5 of 5 | 2 of 5, 1 bad, 2 given up. **Failed the pass mark** |
| Second run, after changes | 5 of 5 | 5 of 5, in 6 to 13 seconds each |
| Third run, with the check for cheating | 5 of 5 | 5 of 5, in 5 to 33 seconds each |

Between the runs, we gave repairs a bigger model, let it read the code around the fault, and showed it the screen each failed try produced. The later runs used the same five tickets, so they show that the changes helped, not how it does on new ones. One of the five trusts the customer's own clock, and a careful reviewer would send that back. Claude chose the faults and wrote the complaints.

We then sent nine complaints in different words, such as "import broken!! cannot read my file". It named the right cause for all nine. For a customer with nothing wrong, it found nothing in one case, and in another it blamed two settings for an invoice that was right.

To check the saved answers, run `node eval/office_check.js`.

### A bug reported two days before

Day.js 1.11.23, the latest release on 31 December 2026, loses the start of the day when the language is Arabic and the time zone is a fixed distance from UTC. [Someone reported it](https://github.com/iamkun/dayjs/issues/3463) on 29 December. We built a small booking tool on the real package, put the bug in a salon's words ("Our day sheet says there are no bookings today, but we have customers coming in all afternoon"), and wrote down the right answer before the run (`eval/preregistration_public_bug.json`). We ran it once.

- **Cause: right.** 132 runs, then language and time zone, only when both are on. The salon differed from us in six settings.
- **Repair: right on that fault.** Two salons get their bookings back, and nothing changes for the other three. The whole job took 29 seconds.
- **What it missed.** Day.js also calls 12 noon "AM" in Arabic, so one line of the repaired day sheet still says 12:00 AM. The engineer didn't notice, and neither did our pass mark. We saw it when we read the result.

It's one bug, Claude picked it, and the report's title names both settings. The tool is in `examples/day-sheet`. To run it yourself, use `npm install` in that folder, then `node bin/works-for-them.js examples/day-sheet/product.js --fix --customer riyadh-salon --say "Our day sheet says there are no bookings today."`

### A bug that isn't fixed yet

sql-formatter 15.10.1, the latest release on 31 December 2026, can turn a working Postgres query into one the database refuses. [Someone reported it](https://github.com/sql-formatter-org/sql-formatter/pull/962) and proposed a fix. We put it in a customer's words, ran the tidied query on a real Postgres engine (PGlite), and wrote the pass mark before the run (`eval/preregistration_open_bug.json`). The engineer ran it 116 times and named `denseOperators`, one setting out of seven. That's the setting in the report. It's one bug and one run, and Claude picked it. The case file is `examples/open/report-query.js`.

### Against an engineer

We also asked a much stronger AI (Claude) to play a forward deployed engineer, with the code and a shell, on five of our tickets and the same 15 bugs. Another AI played the customer. Neither saw the answers. **The engineer did better.**

| | Engineer | Works For Them | Customer alone |
|---|---|---|---|
| Right cause, 5 tickets | 5 | 4 | 3 |
| Correct repair, 5 tickets | 5 | 3 | 0 |
| Right cause, 15 real bugs | 15 | 11 | not tried |
| Reply the customer preferred, not knowing who wrote it | 4 | 1 | |

It's one run with AIs in roles, not real people, and ours used a free model that sees screens and not code. We rewrote our reply template afterwards and it still lost 4 to 1. The use of this tool isn't that it beats an engineer. It starts by itself on every ticket, and compares every screen for every customer each time. Everything is in `eval/engineer_contest.json`.

### Repairs

This is the weaker half, and it **failed its pass mark** (no harmful fix, and at least 14 of 24 fixed, in `eval/preregistration_repair.json`). On 24 invented bugs:

| Fixed | Approved but harmful | Gave up | No cause found |
|---|---|---|---|
| 7 | 1 | 13 | 3 |

Six of the 13 were never tried, because the free AI ran out for the day. The harmful one came from a wrong cause. We also restarted the test twice after finding faults in our own checks, and the file says why. So the engineer never merges, and its pull request lists every screen that changed for someone else.

The contest above also showed that one of our checks was too strict: it threw away correct repairs because a harmless line, such as the customer's own time zone, was still on the screen. We fixed that. Replaying the recorded repairs, the new check lets through correct ones for 5 more of the 24 bugs, and no wrong ones. That's a replay on bugs we had already seen, not a new test, so the score above stays.

To run the real-bug test again with your own free key saved in a file:

```bash
GEMINI_KEY_FILE=~/gemini.key MODELS=gemini-3.1-flash-lite node engine/evaluate.js agent bugs/real.json show
```

## Data

| Tool and report | Faulty | Fixed | Licence | Our answer |
|---|---|---|---|---|
| [croner](https://github.com/Hexagon/croner/issues/499) | 11.1.0 | 11.2.0 | MIT | Right |
| [@internationalized/number](https://github.com/adobe/react-spectrum/issues/10936) | 3.6.9 | 3.6.10 | Apache-2.0 | Right |
| [date-fns](https://github.com/date-fns/date-fns/issues/1571) | 2.26.0 | 2.27.0 | MIT | Right |
| [dayjs](https://github.com/iamkun/dayjs/issues/1941) | 1.11.3 | 1.11.4 | MIT | Right |
| [dayjs](https://github.com/iamkun/dayjs/issues/1030) | 1.8.34 | 1.8.35 | MIT | Right |
| [luxon](https://github.com/moment/luxon/issues/398) | 1.9.0 | 1.10.0 | MIT | Right |
| [cron](https://github.com/kelektiv/node-cron/issues/563) | 1.8.2 | 2.3.0 | MIT | Right |
| [timeago.js](https://github.com/hustcc/timeago.js/issues/100) | 2.0.4 | 2.0.5 | MIT | No answer |
| [i18next](https://github.com/i18next/i18next/issues/1607) | 20.2.1 | 20.2.2 | MIT | No answer |
| [moment-timezone](https://github.com/moment/moment-timezone/issues/1008) | 0.5.37 | 0.5.38 | MIT | Right |
| [date-fns](https://github.com/date-fns/date-fns/issues/1640) | 2.9.0 | 2.10.0 | MIT | Right |
| [date-fns](https://github.com/date-fns/date-fns/issues/2307) | 2.19.0 | 2.20.0 | MIT | Wrong |
| [cron-parser](https://github.com/harrisiirak/cron-parser/issues/404) | 5.5.0 | 5.6.0 | MIT | Right |
| [moment-timezone](https://github.com/moment/moment-timezone/issues/593) | 0.5.23 | 0.5.24 | MIT | No answer |
| [cronstrue](https://github.com/bradymholt/cRonstrue/issues/303) | 2.41.0 | 2.43.0 | MIT | Right |

An AI helper that hadn't seen the agent chose these bugs, put each tool behind a clinic screen, and rewrote the report as a customer's complaint. `bugs/real.json` links every original.

## What's real and what isn't

| Part | Status |
|---|---|
| The three tickets | Real issues, commits, pull requests and replies on GitHub. We filed the tickets. #2 and #3 were started from our own machine and #6 by GitHub. The page replays #2 and #3 |
| Experiments, proof, workaround, failing test and fix check | Real, running in your browser |
| Running it on your own app | Real. Tested on six open-source tools, not yet on a company's product |
| Public bugs | Real tools at both releases. 10 of 15 run live on the page. The other 5 need a time zone or language a web page can't rely on, so their screens are saved from real runs |
| AI answers | Real, recorded on 30 December 2026. Live with your own key |
| Complaints | Rewritten from the public reports |
| Clinic, shop and sales app, their customers, and the bugs in the clinic and the sales app | Invented. The shop's bug is a real one in qs 6.16.0, and the sales app's faults copy common ones |

## Where it stops

- It experiments on a copy, never on live customer data. The one thing it changes for a customer is a setting you allowed.
- When its checks disagree, it says it couldn't find the cause.
- The free AI can be busy or run out for the day. A second run on ticket #6 gave up for that reason.
- It finds causes made of one or two settings, not three or more.
- Its repairs are drafts for a person to read. See the failed tests above.
- If someone complains about a screen that's right, it can still blame a setting.
- The AI doesn't write to customers. We tested that and it failed our pass mark (`eval/dropped/`), so replies are templates filled in by code. A customer (played by an AI) preferred a personal reply 4 times out of 5.
- A workaround has a cost, such as a different language or time zone, and the page says so. It found one for 12 of its 14 answers, though 6 of those are last resorts that show times in another time zone. To confirm it, the demo compares the screen with the fixed release, which a real team wouldn't have yet.

## Prior work

[MissConf](https://leopard-lab.github.io/paper/ICSE2024-YingFu.pdf) (ICSE 2024) uses a language model to find a missing setting in technical bug reports. [PlayerZero](https://playerzero.ai/use-cases/support-engineering) sells AI root-cause analysis for support teams. We start from a customer's plain complaint, run the product with their settings, and look for causes that need two settings together.

## How it was made

Built during the hackathon with Claude, which wrote the code and ran the tests under a person's direction. See `CHANGELOG.md` for dates. MIT licence. The page uses the Geist typeface (SIL Open Font License).
