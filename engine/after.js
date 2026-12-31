// What a forward deployed engineer does once the cause is known: get the customer working, hand it over, check the fix.
// Code only. Nothing here asks the AI.
const { DEFAULTS, WORKFLOWS, CUSTOMERS, pick } = require("./lab"), { NAME, SCREEN, val, title, and, cause } = require("./words");
// settings a customer can change without help, the least disruptive first
const CAN = [["network", w => `use a stable connection for ${SCREEN[w]}`, ""],
  ["clock", () => `switch to the ${parseInt(DEFAULTS.clock)}-hour clock`, `Times will show in ${parseInt(DEFAULTS.clock)}-hour style.`],
  ["locale", () => `switch the language to ${val("locale", DEFAULTS.locale)}`, "The app won't be in their language until the fix arrives."],
  ["timezone", () => `set the time zone to ${DEFAULTS.timezone}`, `A last resort: times will show in ${DEFAULTS.timezone.split("/")[1]} time, so staff must convert them.`]];
// put one part of the cause back on the customer's full setup; keep it only if their screen then matches the fixed release
function workaround(app, fixed, env, w, found) {
  for (const [k, act, catch_] of CAN) { if (!found.includes(k)) continue; const e = { ...env, [k]: DEFAULTS[k] }, text = app.run(w, e);
    if (text === fixed.run(w, e) && text !== app.run(w, env)) return { k, act: act(w), catch: catch_, text, say: `Hi, we found it. ${SCREEN[w]} goes wrong on your setup because of ${cause(found, env)}. Until it's fixed, please ${act(w)}. We tried this on a copy of your setup and the mistake didn't appear.` }; }
  return null;
}
// run the faulty and the fixed release side by side for one setup
const changed = (app, fixed, env) => WORKFLOWS.filter(w => app.run(w, env) !== fixed.run(w, env));
const others = (app, fixed, customer) => Object.entries(CUSTOMERS).filter(([n]) => n !== customer).map(([n, c]) => ({ n, screens: changed(app, fixed, c) }));
function checkFix(app, fixed, env, w, found, rest) { const mine = changed(app, fixed, env), hit = rest.filter(o => o.screens.length);
  return { mine, hit, setups: rest.length + 1, runs: (rest.length + 1) * WORKFLOWS.length * 2, same: (rest.length + 1) * WORKFLOWS.length - mine.length - hit.reduce((n, o) => n + o.screens.length, 0),
    holds: app.run(w, pick(env, found)) !== fixed.run(w, pick(env, found)) }; }   // false when the named cause was not the real one
function issue({ complaint, app, env, w, found, runs, differ, test, way, say = cause, name = SCREEN[w] }) { const run = s => app.run(w, s), block = t => "```\n" + t + "\n```", rest = Object.fromEntries(Object.entries(env).filter(([k]) => !found.includes(k)));
  return { title: `${name} is wrong with ${say(found, env)}`, body: `**Customer's words:** "${complaint}"

**Cause:** it breaks with ${say(found, env)}${found.length > 1 ? ", only when both are on" : ""}. Found after ${runs} app runs, out of ${differ} settings that differ from ours.

**With only that switched on (broken):**
${block(run(pick(env, found)))}

**Their full setup with only that switched off (works):**
${block(run(rest))}

**A test that fails until this is fixed:**
${"```js\n" + test + "\n```"}

**What the customer can do today:** ${way ? way.act[0].toUpperCase() + way.act.slice(1) + "." + (way.catch ? " " + way.catch : "") : "nothing safe that we found."}` }; }
module.exports = { workaround, others, checkFix, issue };
