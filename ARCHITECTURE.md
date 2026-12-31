# Architecture

Works For Them has one rule: **code runs the experiments, and the AI only gives opinions about them.** An answer reaches your team only when an experiment backs it, and a repair reaches you only when code has compared every screen for every customer.

## The parts

```mermaid
flowchart TB
  subgraph Code
    C1[Copy the setup<br>engine/lab.js]
    C2[Run every screen with each setting,<br>alone and in pairs<br>engine/agent.js]
    C3[Switch only the suspect on,<br>then only the suspect off]
    C4[Workaround, handoff, fix check<br>engine/after.js]
  end
  subgraph AI
    A1[Name a suspect]
    A2[Look for the mistake on each screen]
    A3[Pick a missing second setting]
  end
  C1 --> C2 --> A1 --> C3 --> A2
  A2 -- mistake follows the suspect --> C4
  A2 -- needed, but not enough --> A3 --> C4
  A2 -- ruled out, first time --> A1
  A2 -- ruled out, second time --> P[Pass it to a person]
```

- **The app under test** is a function: give it a screen name and settings, and it returns the text a customer sees. That makes one experiment take well under a millisecond on most screens, so hundreds are affordable.
- **Experiments** cover all 10 screens with each differing setting alone and in every pair. A change is kept only if no smaller experiment already explains it. That turns 381 runs into about 20 changes to read.
- **AI calls:** it took 2 to 4 per complaint in the real-bug test, and can never exceed 6 unless a call is retried. Each must answer in a fixed format, and can only name settings that really differ for this customer.
- **Any app can be plugged in.** A case file gives the settings and one function per screen (`engine/own.js`). It runs every experiment first, so a screen can be slow or asynchronous, and compares screens letter by letter. The agent itself is the same one.
- **The same engine** runs in Node and in the browser. `build.js` swaps in a browser version of two files: the app loader and the model caller.

## Acting on it

`engine/act.js` works one ticket from start to finish. The AI writes the repair, and code decides whether you ever see it.

```mermaid
flowchart LR
  L["Label on a GitHub issue"] --> A[Find and prove the cause]
  A -- not proved --> H[Ask a question, or hand it to a person]
  A --> S[Switch an allowed setting on their account]
  S --> R[Later release, or an AI edit, in a separate git worktree]
  R --> J{Same screens for everyone without the cause?}
  J -- no --> R
  J -- yes --> T[New test: fails before, passes after]
  T --> P[Pull request and reply]
  P --> M[A person merges]
  M --> C[Run their setup on the live code, reply again]
```

- **What it may touch is listed in the product file:** which files, which packages and which settings. It can't edit anything else.
- **The repair happens in a separate copy** of the repository, so a rejected try leaves nothing behind.
- **A repair is rejected** if it leaves all of the wrong text in place, or if a screen changes for a customer who doesn't have the cause. If others have it too, a second AI check looks at those screens without knowing which is new. It can only stop a repair, never approve one.
- **It never merges.** The workflow can open pull requests, and a person decides.

## Tickets from strangers

Anyone can file a ticket for the demo, so `engine/live.js` treats the text as hostile.

- **The job can read the code and write comments, nothing else.** It can't push, open a pull request or change an account (`.github/workflows/live.yml`).
- **Code the AI wrote runs in a locked container:** no network, no keys, no writable files, limited memory and time (`engine/box.js`). A ticket could try to steer the AI into writing bad code, and there would be nothing for that code to reach. A test tries it.
- **The customer's name must be on our list,** and their words are cut to 600 characters and never posted back.
- **There's a daily limit,** for everyone and for each person, because the free AI has one.

## The release check

Finding a cause needs an AI, because only a reader can say which change on a screen is *wrong*. Comparing two versions doesn't: any difference is a fact. So `engine/compare.js` has no AI in it.

1. Run every screen for every customer on the old and the new code.
2. For each customer who sees a difference that our own setup doesn't show, switch on their settings one at a time, then in pairs, until the difference appears. That names the cause.

The page runs this same file in the browser.

## Other apps

`engine/connect.js` is a small MCP client (local programs and hosted servers), and `engine/serve.js` is an MCP server.

- **Only the product file calls connected apps.** The AI has no access to them, and customer text never becomes a command.
- **A connected program gets a short list of environment variables**, so it never sees the engineer's own keys (`test/act.test.js`).
- **A setting switched in another app is put back after the merge.** The pull request carries a small file that says what to restore, so a person reviews that too.
- **The tools that Claude can call only read.** They can't open a pull request or change a customer's account.

## When something goes wrong

| What goes wrong | What happens | Where to see it |
|---|---|---|
| The AI blames a harmless change | Its own check rules it out and it gets one more try | "One it couldn't find" on the Look inside page |
| Both tries fail | No answer. The bug goes to a person | `test/engine.test.js` |
| The AI names one setting when the cause is two | Code tries every partner setting with it | `engine/agent.js` |
| The AI names a setting that isn't involved | Code tests each half alone, and drops the extra one | `engine/agent.js` |
| The AI names an extra setting that changes nothing on the screen | Code drops it | `test/own.test.js` |
| The AI "sees" the mistake on a screen identical to the developer's own | Code overrules it and looks for a second setting | `test/own.test.js` |
| The free model is busy or down | It retries, then gives no answer. It never makes one up | `test/engine.test.js` |
| A recorded answer no longer matches the experiments | The test suite fails, and the page tells the visitor | `test/engine.test.js` |
| A workaround doesn't really work | It is dropped unless the customer's screen matches the fixed release | `engine/after.js` |
| A repair gets the right screen by taking out a check, or by typing in the answer | The AI reads the change itself and it's rejected. It can stop a repair, never approve one | `engine/fix.js` |
| It can't find the cause | One second look, starting with a different model | `engine/own.js` |
| A repair changes something for an unaffected customer | Rejected, and the AI gets up to five tries | `engine/fix.js` |
| A repair changes something for a customer who shares the cause | The pull request says "Please look at these" | [Pull request #7](https://github.com/debi910/works-for-them/pull/7) |
| The AI goes quiet on a second run | It leaves the earlier pull request and reply as they are. The first version overwrote the reply, so we fixed that | `test/act.test.js` |
| No repair passes | It opens no pull request and gives the team the proof | `engine/act.js` |
| A free model has used up its day | It moves on to the next of eight | `engine/model.js` |
| **The cause is wrong, and so is the repair** | **Not always caught.** It approved 1 harmful repair in 24 invented bugs (u07). A person reading the pull request is the last check | `eval/repair_invented.json` |
| **The AI wrongly approves its own check** | **Not caught before the handoff.** It happened once in 15 real bugs (r12). The fix check exposes it later, because the fixed release makes no difference to the setting we blamed | date-fns 2.19.0 on the Look inside page |

The two bold rows are the main weaknesses. The check runs real experiments, but the AI still reads the four screens.

## Why it's built this way

- **Why not AI alone?** The same model without experiments got 8 of 15 real bugs right and 7 wrong. With them it got 11 right and 1 wrong.
- **Why not code alone?** Code sees that a screen changed, not that it's wrong. A script got 2 right and 12 wrong.
- **Why only pairs?** Eight settings make 36 single and paired experiments a screen, but 255 of every size. We chose speed, so a cause made of three settings is missed.
- **Why no server?** The page is static, so it's free to host and has no login or stored data. A visitor's Gemini key stays in the tab's memory and goes only to Google.

## Growing it

The number of runs grows with the square of the settings: 8 settings need 36 combinations a screen, and 20 need 210. Runs don't depend on each other, so they can be split across machines. AI calls don't grow with the number of runs, only the length of the list they read, which is capped at 120 changes. We haven't tested it at that size.
