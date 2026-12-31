// node probe.js product.js < people.json : runs every screen for every person given, in a fresh process, and prints what they see.
const { run } = require("./own"), path = require("path");
(async () => {
  let input = ""; for await (const chunk of process.stdin) input += chunk;
  const { screens } = require(path.resolve(process.argv[2])), out = {};
  for (const [who, settings] of Object.entries(JSON.parse(input))) {
    out[who] = {};
    for (const w of Object.keys(screens)) out[who][w] = await run(screens, w, settings);
  }
  process.stdout.write(JSON.stringify(out), () => process.exit(0));
})();
