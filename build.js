// node build.js : builds the static site into docs/ (GitHub Pages serves that folder)
const fs = require("fs"), path = require("path"), esbuild = require("esbuild"), { source, load, fixedApp, setup, differing, pick, DEFAULTS } = require("./engine/lab"), { hash } = require("./site/model");
const G = "site/gen", read = f => JSON.parse(fs.readFileSync(f)); fs.rmSync(G, { recursive: true, force: true }); fs.mkdirSync(G, { recursive: true }); fs.rmSync("docs", { recursive: true, force: true }); fs.mkdirSync("docs");
const SAVED = { r08: "zone", r11: "zone", r12: "zone", r13: "zone", r02: "language" };   // a web page can't change the computer's time zone, and Chrome has no Sindhi, so these screens are saved from Node
const evals = read("eval/agent_real.json"), plain = read("eval/plain_real.json"), script = read("eval/script_real.json"), demo = read("eval/demo_recordings.json");
const cases = [], own = [], after = require("./engine/after");
// one clinic screen on the real tool, faulty and fixed, running live in the browser
function liveCode(bug) { const seen = new Set(), { screen } = require("./real/" + bug.id), env = setup(bug); // which files of the tool the screen loads
  for (const e of [{ ...DEFAULTS }, { ...DEFAULTS, ...env }]) screen(e, p => { seen.add(p || ""); return require(bug.bad_alias + (p ? "/" + p : "")); });
  const lib = a => `{ ${[...seen].map(p => `${JSON.stringify(p)}: () => require(${JSON.stringify(a + (p ? "/" + p : ""))})`).join(", ")} }`;
  return `const clean = require("../../engine/app"), { screen } = require("../../real/${bug.id}");
const app = lib => ({ ...clean, run(w, env) { if (w !== ${JSON.stringify(bug.workflow)}) return clean.run(w, env); try { return screen({ ...clean.DEFAULTS, ...env }, p => lib[p || ""]()).join("\\n"); } catch (x) { return "Something went wrong. Please try again.\\n(" + x.message + ")"; } } });
exports.bad = app(${lib(bug.bad_alias)}); exports.good = app(${lib(bug.good_alias)}); exports.live = true;`; }
for (const bug of [...read("bugs/unseen.json").filter(b => demo.some(d => d.id === b.id)), ...read("bugs/real.json")]) {
  const rec = demo.find(d => d.id === bug.id) || evals.find(d => d.id === bug.id), of = l => (l.find(d => d.id === bug.id) || {}).result;
  let code;
  if (!bug.real) { fs.writeFileSync(`${G}/${bug.id}_app.js`, source(bug)); code = `exports.bad = require("./${bug.id}_app"); exports.good = require("../../engine/app"); exports.live = true;`; }
  else if (SAVED[bug.id]) { // every combination of this customer's settings, saved
    const ks = differing(bug), env = setup(bug), texts = [], save = app => [...Array(1 << ks.length).keys()].map(n => { const t = app.run(bug.workflow, pick(env, ks.filter((_, i) => n >> i & 1))); let i = texts.indexOf(t); if (i < 0) i = texts.push(t) - 1; return i; });
    const bad = save(load(bug)), good = save(fixedApp(bug));
    code = `const clean = require("../../engine/app"), ks = ${JSON.stringify(ks)}, D = clean.DEFAULTS, texts = ${JSON.stringify(texts)};
const app = map => ({ ...clean, run: (w, env) => w !== ${JSON.stringify(bug.workflow)} ? clean.run(w, env) : texts[map[ks.reduce((n, k, i) => n | (env[k] !== undefined && env[k] !== D[k] ? 1 << i : 0), 0)]] });
exports.bad = app(${JSON.stringify(bad)}); exports.good = app(${JSON.stringify(good)}); exports.live = false;`; }
  else code = liveCode(bug);
  fs.writeFileSync(`${G}/${bug.id}.js`, code);
  // on the visitor's own setup the computer's time zone is the right one, so those tools run live there too
  if (bug.real && SAVED[bug.id] !== "language") { if (SAVED[bug.id]) fs.writeFileSync(`${G}/${bug.id}_own.js`, liveCode(bug)); own.push([bug.id, SAVED[bug.id] ? `${bug.id}_own` : bug.id]); }
  cases.push({ id: bug.id, real: !!bug.real, customer: bug.customer, env: bug.env, workflow: bug.workflow, complaint: bug.complaint, issue: bug.issue, tool: bug.tool, bad: bug.bad_version, good: bug.good_version, truth: rec.true_causes, happened: bug.what_really_happens,
    result: rec.result, plain: of(plain), script: of(script), ticket: bug.id === "t12" ? "https://github.com/debi910/works-for-them/issues/1" : undefined, live: !SAVED[bug.id], saved: SAVED[bug.id], peers: SAVED[bug.id] && after.others(load(bug), fixedApp(bug), bug.customer), recorded: (rec.recorded || "2026-12-30").slice(0, 10), answers: rec.log.filter(l => l.a).map(l => ({ model: l.model, a: l.a, h: hash(l.user) })) });
}
fs.writeFileSync(`${G}/cases.json`, JSON.stringify(cases));
const alone = read("eval/plain_own_apps.json"), head = f => fs.readFileSync(`examples/${f}`, "utf8").match(/Real bug: (.+?), fixed in (.+?)\. (https\S+)/);   // the six bugs run through a case file
fs.writeFileSync(`${G}/apps.json`, JSON.stringify(read("eval/agent_own_apps.json").map(r => { const [, tool, , link] = head(r.id), c = require("./examples/" + r.id); return { tool, link, about: c.about, complaint: c.complaint, truth: r.true_causes[0].split("+"), result: r.result, plain: alone.find(x => x.id === r.id).result }; })));
// the two tickets the engineer worked on GitHub, with the faulty product and the version its own fix produced, both running live on the page
const { edit } = require("./engine/fix"), acts = {};
for (const k of ["clinic", "shop"]) { const r = read(`eval/acts/${k}.json`), f = r.fix, p = require(`./demo/${k}/product`), theirs = k === "shop" ? { ...p.customers[r.customer], [r.protected.setting]: r.protected.from } : p.customers[r.customer];
  acts[k] = { ticket: +r.ticket, ticketUrl: r.ticketUrl, customer: r.customer, complaint: r.complaint, runs: r.runs, found: r.found, screen: r.screen, because: r.because, wrong: r.wrong, protected: r.protected, tried: r.tried.map(t => ({ what: t.what, ok: t.ok })), pr: r.pr, prNumber: r.prNumber, reply: r.reply, replyUrl: r.replyUrl, calls: r.calls, seconds: Math.round((Date.parse(r.finished) - Date.parse(r.started)) / 1000), ours: p.ours, theirs, title: f.title, edits: f.edits, check: { same: f.check.same, screens: f.check.screens, people: f.check.people }, people: Object.fromEntries(Object.entries(p.customers).map(([n, s]) => [n, n === r.customer ? theirs : s])) }; }
fs.writeFileSync(`${G}/acts.json`, JSON.stringify(acts));
fs.mkdirSync(`${G}/clinic`, { recursive: true }); for (const f of ["app.js"]) fs.copyFileSync(`demo/clinic/${f}`, `${G}/clinic/${f}`); edit(`${G}/clinic`, ["app.js"], acts.clinic.edits); const shop = fs.readFileSync("demo/shop/search.js", "utf8"); for (const v of ["6160", "6163"]) fs.writeFileSync(`${G}/shop_${v}.js`, shop.replace('require("qs")', `require("qs${v}")`));
// five changes to the clinic's code for the release check on the page. The first four each break someone; the last breaks nobody
const TIDY = [["Tomorrow is today plus 24 hours", "start = atLocal(env, 1, 9), end", "start = atLocal(env, 0, 9) + DAY, end"], ["A shorter sum for the week calendar", "back = (dow - first + 7) % 7", "back = dow - first"], ["Sort names without the language", "a.name.localeCompare(b.name, env.locale)", "(a.name < b.name ? -1 : a.name > b.name ? 1 : 0)"], ["Read typed numbers with parseFloat", 'read = text.map(t => +[...t].filter(ch => /\\d/.test(ch) || ch === mark).join("").replace(mark, "."));', 'read = text.map(t => parseFloat(t.replace(/,/g, "")));'], ["The same sum, written another way", "back = (dow - first + 7) % 7", "back = (7 + dow - first) % 7"]];
{ const src = fs.readFileSync("demo/clinic/app.js", "utf8"); TIDY.forEach(([, a, b], i) => { if (src.split(a).length > 2) throw Error("change " + i); fs.writeFileSync(`${G}/clinic/change_${i}.js`, src.replace(a, () => b)); }); const p = require("./demo/clinic/product");
  fs.writeFileSync(`${G}/changes.js`, `export const ours = ${JSON.stringify(p.ours)}, customers = ${JSON.stringify(p.customers)}, words = ${JSON.stringify(p.words)}, list = ${JSON.stringify(TIDY.map(([title, was, now]) => ({ title, was, now })))}, load = [${TIDY.map((_, i) => `() => import("./clinic/change_${i}.js")`).join(", ")}], now = () => import("../../demo/clinic/app.js");`); }
fs.writeFileSync(`${G}/people.json`, JSON.stringify(["office", "clinic", "shop"].map(k => { const p = require(`./demo/${k}/product`), all = s => Object.fromEntries(Object.entries(p.screens).map(([w, f]) => [w, String(f({ ...p.ours, ...s }))])); return { kind: k, words: Object.fromEntries(Object.keys(p.screens).map(w => [w, (p.words || {})[w] || w])), ours: all({}), people: Object.fromEntries(Object.entries(p.customers).map(([n, s]) => [n, all(s)])) }; })));
fs.writeFileSync(`${G}/open.json`, JSON.stringify({ complaint: require("./examples/open/report-query").complaint }));
// one recorded run where the AI's first answer was wrong and the experiment threw it out
{ const bug = read("bugs/unseen.json").find(b => b.id === "t13"), r = read("eval/agent_unseen.json").find(x => x.id === "t13"), env = setup(bug), bad = l => l.filter(x => x.result === "wrong").length; fs.writeFileSync(`${G}/doubt_app.js`, source(bug));
  fs.writeFileSync(`${G}/doubt.json`, JSON.stringify({ complaint: bug.complaint, screen: bug.workflow, env: pick(env, differing(bug)), blamed: r.log.filter(l => l.a && l.a.settings).map(l => l.a.settings[0]), score: { alone: bad(plain), with: bad(evals), none: evals.filter(x => x.result === "none").length } })); }
fs.writeFileSync(`${G}/products.js`, `const clinic = a => Object.fromEntries(a.WORKFLOWS.map(w => [w, s => a.run(w, s)])), shop = a => ({ "Search page": a.searchPage, "Share link": a.shareLink });
module.exports = { clinic: { now: clinic(require("../../demo/clinic/app")), fixed: clinic(require("./clinic/app")) }, shop: { now: shop(require("./shop_6160")), fixed: shop(require("./shop_6163")) } };`);
fs.writeFileSync(`${G}/load.js`, `export default { ${cases.map(c => `${c.id}: () => import("./${c.id}.js")`).join(", ")} };\nexport const own = { ${own.map(([id, f]) => `${id}: () => import("./${f}.js")`).join(", ")} };`);
const swap = { name: "swap", setup(b) {
  b.onResolve({ filter: /^\.\/(lab|model)$/ }, a => a.importer.includes(`${path.sep}engine${path.sep}`) ? { path: path.resolve("site", a.path + ".js") } : undefined);
  b.onResolve({ filter: /^(node:)?(child_process|fs|path|util|events|os|crypto|worker_threads)$/ }, a => ({ path: a.path, namespace: "empty" })); b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "module.exports = {};" })); } };
esbuild.build({ entryPoints: { main: "site/main.js", inside: "site/inside.js", style: "site/style.css" }, bundle: true, splitting: true, format: "esm", outdir: "docs", minify: true, target: "es2022", platform: "browser", mainFields: ["main"], conditions: ["require", "default"], chunkNames: "chunks/[name]-[hash]", assetNames: "fonts/[name]", loader: { ".woff2": "file", ".woff": "empty" }, external: [], define: { "process.env.NODE_ENV": '"production"', global: "globalThis" }, plugins: [swap], logLevel: "warning", metafile: true }).then(r => {
  for (const f of ["index.html", "inside.html"]) fs.copyFileSync("site/" + f, "docs/" + f); fs.copyFileSync("media/pr.webp", "docs/pr.webp"); fs.writeFileSync("docs/.nojekyll", ""); const o = r.metafile.outputs; console.log("built", cases.length, "cases; first load", Math.round((o["docs/main.js"].bytes + o["docs/style.css"].bytes) / 1024), "KB");
}).catch(() => process.exit(1));
