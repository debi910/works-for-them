// A real bug that was still open on 31 December 2026: sql-formatter 15.10.1, the latest release. https://github.com/sql-formatter-org/sql-formatter/pull/962
// The tidied query runs on a real Postgres (PGlite), so the error is the database's own.
const { format } = require("sql-formatter"), { PGlite } = require("@electric-sql/pglite");
const QUERY = "select customer, round(amount * 1.05 ^ -years, 2) as worth_today from promises where paid = false order by customer";
let db; const ready = () => db ||= (async () => { const d = new PGlite(); await d.exec("create table promises (customer text, amount numeric, years int, paid boolean); insert into promises values ('Asha', 1000, 2, false), ('Ben', 500, 5, false), ('Chloe', 750, 1, true)"); return d; })();
const tidy = s => format(QUERY, { language: "postgresql", ...s });
module.exports = {
  about: "a reporting tool that tidies the queries its customers write",
  complaint: "Our report on unpaid promises worked last week. We pressed Tidy, and now the database won't run it.",
  ours: { tabWidth: 2, keywordCase: "preserve", functionCase: "preserve", logicalOperatorNewline: "before", expressionWidth: 50, denseOperators: false, newlineBeforeSemicolon: false },
  theirs: { tabWidth: 4, keywordCase: "upper", functionCase: "lower", logicalOperatorNewline: "after", expressionWidth: 90, denseOperators: true, newlineBeforeSemicolon: true },
  screens: { "Tidied query": tidy, "Report": async s => { const r = await (await ready()).query(tidy(s)); return r.rows.map(x => `${x.customer}: ${x.worth_today}`).join("\n"); } },
  canChange: ["denseOperators", "keywordCase", "tabWidth"],
};
