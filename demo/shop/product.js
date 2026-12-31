// The shop, as the engineer sees it. The shop and its accounts are invented. The bug is real: qs 6.16.0, https://github.com/ljharb/qs/pull/630
const fs = require("fs"), path = require("path"), shop = require("./search"), at = f => path.join(__dirname, "accounts", f);
const accounts = Object.fromEntries(fs.readdirSync(at("")).map(f => [f.replace(".json", ""), JSON.parse(fs.readFileSync(at(f)))]));
module.exports = {
  about: "an online shop",
  ours: { comma: false, interpretNumericEntities: false, allowDots: false, duplicates: "combine", parameterLimit: 1000, depth: 5 },
  customers: accounts,
  screens: { "Search page": shop.searchPage, "Share link": shop.shareLink },
  canSwitch: { interpretNumericEntities: "City names with special letters will show as codes until the fix is live." },   // settings we may change on an account
  switchSetting: (customer, key, value) => { const s = JSON.parse(fs.readFileSync(at(customer + ".json"))); s[key] = value; fs.writeFileSync(at(customer + ".json"), JSON.stringify(s, null, 2) + "\n"); },
  dependencies: ["qs"],
  files: ["search.js"],
  words: { "Search page": "The search page", "comma=true": "short links", "interpretNumericEntities=true": "special letters in city names" },
};
