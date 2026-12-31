// Comparison: the same model, given everything except the experiments. One call, no checking.
const { load, setup, differing, DEFAULTS, WORKFLOWS } = require("./lab"), { ask, str, arr, obj } = require("./model");
async function plain(bug, log = []) {
  const app = load(bug), env = setup(bug), ks = differing(bug), D = bug.defaults || DEFAULTS, W = bug.workflows || WORKFLOWS;
  const j = await ask(bug.role || "You are a forward deployed engineer. A customer says a clinic booking app misbehaves for them. It works on the developer's default setup. Be brief.",
    `Complaint: "${bug.complaint}"\n\nThe customer's settings that differ from the developer's:\n${ks.map(k => `${k}=${env[k]} instead of ${D[k]}`).join("\n")}\n\n${W.map(w => `<${w}, developer's setup>\n${app.run(w, {})}\n<${w}, customer's full setup>\n${app.run(w, env)}`).join("\n")}\n\nMost differences are normal. Name the screen and the smallest set of settings (one, or two together) that causes the mistake in the complaint. Leave settings empty if you are not sure.`,
    obj({ reasoning: str, mistake: str, screen: { type: "string", enum: W }, settings: arr({ type: "string", enum: ks }, 2) }), log);
  return { found: j && j.settings.length ? [...new Set(j.settings)] : null, runs: W.length * 2, workflow: j && j.screen, why: j && j.mistake };
}
module.exports = { plain };
