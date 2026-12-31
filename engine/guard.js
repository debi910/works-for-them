// Before a change ships: run the old and the new code with every customer's settings, and say who would see something different.
const fs = require("fs"), os = require("os"), path = require("path"), github = require("./github"), { compare, OURS } = require("./compare"), { probe, npm, sh } = require("./fix"), { open } = require("./connect");
const MARK = "<!-- works-for-them: release check -->", pretty = n => n.split(/[_-]/).map(x => x[0].toUpperCase() + x.slice(1)).join(" "), cell = l => l.length ? l.slice(0, 3).map(x => "`` " + x.replace(/\|/g, "\\|") + " ``").join("<br>") + (l.length > 3 ? `<br>and ${l.length - 3} more` : "") : "nothing";
async function guard({ file, base = "main" }) {
  const root = sh(path.dirname(path.resolve(file)), "git", ["rev-parse", "--show-toplevel"]).trim(), rel = path.relative(root, path.resolve(file)), product = require(path.resolve(file)), apps = await open(product.connect), old = fs.mkdtempSync(path.join(os.tmpdir(), "before-"));
  try {
    const customers = typeof product.customers === "function" ? await product.customers(apps) : product.customers || {};
    const from = sh(root, "git", ["merge-base", base, "HEAD"]).trim(); sh(root, "git", ["worktree", "add", "-q", "--detach", old, from]);
    const place = path.join(old, rel); if (!fs.existsSync(place)) throw Error(`${rel} doesn't exist on ${base} yet, so there is nothing to compare with.`);
    if (fs.existsSync(path.join(path.dirname(place), "package-lock.json"))) npm(path.dirname(place), "ci");
    const r = await compare({ ours: product.ours, customers }, async people => [probe(place, people), probe(path.resolve(file), people)]);
    return { ...r, base, words: product.words || {} };
  } finally { try { sh(root, "git", ["worktree", "remove", "--force", old]); } catch {} await apps.close(); }
}
function report(r) {
  const say = b => b ? Object.entries(b).map(([k, v]) => r.words[`${k}=${v}`] || r.words[k] || `${k}=${typeof v === "string" ? v : JSON.stringify(v)}`).join(" and ") : null, name = w => (r.words[w] || w).replace(/_/g, " "), hidden = r.hits.filter(h => h.hidden), who = [...new Set(hidden.map(h => h.who))], mine = r.hits.filter(h => h.who === OURS), tail = `\n\nI ran ${r.screens} screens for ${r.customers} customers, before and after, ${r.runs.toLocaleString("en")} runs in all. There's no AI in this check.`;
  if (!r.hits.length) return `**No customer will see a difference.**${tail}`;
  const head = who.length ? `**${mine.length ? "Some of this change won't show on your own setup" : "On your own setup nothing changes"}, but ${who.length} of ${r.customers} customers will see something different.** Is that what you meant?` : `**This changes ${mine.map(h => name(h.screen)).join(", ")} for ${r.reached.length} of ${r.customers} customers, and you can see it on your own setup too.**`;
  const rows = hidden.slice(0, 20).map(h => `| ${pretty(h.who)} | ${name(h.screen)} | ${say(h.because) || "a mix of three or more settings"} | ${cell(h.was)} | ${h.crash ? "**crashes:** " : ""}${cell(h.now)} |`);
  return head + (rows.length ? `\n\n| Customer | Screen | Because of | Before | After |\n|---|---|---|---|---|\n${rows.join("\n")}${hidden.length > 20 ? `\n\nAnd ${hidden.length - 20} more.` : ""}` : "") + tail;
}
// One comment per pull request, kept up to date
async function post(repo, pr, text) { const body = `${MARK}\n${text}\n\n---\n_Written by [Works For Them](https://github.com/debi910/works-for-them), an AI forward deployed engineer._`, mine = (await github.comments(repo, pr)).find(c => c.body.startsWith(MARK)); return mine ? github.edit(repo, mine.id, body) : github.comment(repo, pr, body); }
module.exports = { guard, report, post };
