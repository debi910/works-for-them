// node --test : opens the built page in Chrome, plays the main path, and compares every live screen with Node
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), P = require("puppeteer-core"), serve = require("./serve"), { load, setup } = require("../engine/lab");
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "../site/gen/cases.json"))), CHROME = process.env.CHROME || "/usr/bin/google-chrome";
const all = [...JSON.parse(fs.readFileSync(path.join(__dirname, "../bugs/real.json"))), ...JSON.parse(fs.readFileSync(path.join(__dirname, "../bugs/unseen.json")))];
test("the page", { timeout: 120000 }, async t => { const s = await serve(), b = await P.launch({ executablePath: CHROME, args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"], env: { ...process.env, TZ: "Pacific/Auckland" } }), p = await b.newPage(), errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); await p.setViewport({ width: 390, height: 844 });
  try { for (const c of cases) await t.test(`${c.id} ${c.tool || "invented"}`, async () => { await p.goto("about:blank"); await p.goto(s.url + "#" + c.id); await p.waitForSelector("#go");
      const norm = x => x.normalize("NFKC").replace(/\s+/g, " ").trim(), shown = await p.$$eval("#case .screen pre", x => x.map(e => [...e.children].map(l => l.textContent).join("\n"))), bug = all.find(x => x.id === c.id), app = load(bug);
      assert.equal(norm(shown[0]), norm(app.run(c.workflow, {}))); assert.equal(norm(shown[1]), norm(app.run(c.workflow, setup(bug))));
      await p.click("#go"); await p.waitForFunction(() => document.querySelector("#go").textContent === "Run it again", { timeout: 30000 });
      const end = await p.$eval(".sheet", x => x.innerText); if (c.result === "none") assert.match(end, /couldn't find/); else assert.match(end, /^It breaks with/); assert.equal(/This answer is wrong/.test(end), c.result === "wrong");
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scrolling on a phone"); });
    assert.deepEqual(errors, []); } finally { await b.close(); s.close(); } });
