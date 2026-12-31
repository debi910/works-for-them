# Architecture

Works For Them has one rule: **code runs the experiments, and the AI only gives opinions about them.** An answer reaches your team only when an experiment backs it.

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

## When something goes wrong

| What goes wrong | What happens | Where to see it |
|---|---|---|
| The AI blames a harmless change | Its own check rules it out and it gets one more try | "One it couldn't find" on the page |
| Both tries fail | No answer. The bug goes to a person | `test/engine.test.js` |
| The AI names one setting when the cause is two | Code tries every partner setting with it | `engine/agent.js` |
| The AI names a setting that isn't involved | Code tests each half alone, and drops the extra one | `engine/agent.js` |
| The AI names an extra setting that changes nothing on the screen | Code drops it | `test/own.test.js` |
| The AI "sees" the mistake on a screen identical to the developer's own | Code overrules it and looks for a second setting | `test/own.test.js` |
| The free model is busy or down | It retries, then gives no answer. It never makes one up | `test/engine.test.js` |
| A recorded answer no longer matches the experiments | The test suite fails, and the page tells the visitor | `test/engine.test.js` |
| A workaround doesn't really work | It is dropped unless the customer's screen matches the fixed release | `engine/after.js` |
| A fix changes something for another customer | The fix check lists every screen that changed | `engine/after.js` |
| **The AI wrongly approves its own check** | **Not caught before the handoff.** It happened once in 15 real bugs (r12). The fix check exposes it later, because the fixed release makes no difference to the setting we blamed | date-fns 2.19.0 on the page |

The last row is the main weakness. The check runs real experiments, but the AI still reads the four screens.

## Why it's built this way

- **Why not AI alone?** The same model without experiments got 8 of 15 real bugs right and 7 wrong. With them it got 11 right and 1 wrong.
- **Why not code alone?** Code sees that a screen changed, not that it's wrong. A script got 2 right and 12 wrong.
- **Why only pairs?** Eight settings make 36 single and paired experiments a screen, but 255 of every size. We chose speed, so a cause made of three settings is missed.
- **Why no server?** The page is static, so it's free to host and has no login or stored data. A visitor's Gemini key stays in the tab's memory and goes only to Google.

## Growing it

The number of runs grows with the square of the settings: 8 settings need 36 combinations a screen, and 20 need 210. Runs don't depend on each other, so they can be split across machines. AI calls don't grow with the number of runs, only the length of the list they read, which is capped at 120 changes. We haven't tested it at that size.
