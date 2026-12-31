// The demo shop again, but its customers live in a Postgres database, reached through DBHub (https://github.com/bytebase/dbhub).
// Try it with an empty database. The first command makes the tables:
//   export DATABASE_URL=postgres://...
//   node demo/shop/connected.js
//   node bin/works-for-them.js demo/shop/connected.js --customer harbour-market --say "We tick two colours and nothing matches." --fix
const shop = require("./product"), text = s => `'${String(s).replace(/'/g, "''")}'`;
const sql = async (database, q) => { const r = await database("execute_sql", { sql: q }); return r.data.statements[0].rows; };
module.exports = {
  ...shop,
  connect: {
    database: { command: "npx", args: ["-y", "@bytebase/dbhub@2.9.0"], env: { DSN: "$DATABASE_URL" } },
    // sentry: { url: "https://mcp.sentry.dev/mcp", token: "SENTRY_TOKEN" },   // any other MCP server, hosted or local
  },
  customers: async ({ database }) => Object.fromEntries((await sql(database, "select name, settings from accounts order by name")).map(r => [r.name, typeof r.settings === "string" ? JSON.parse(r.settings) : r.settings])),
  switchSetting: async (customer, key, value, { database }) => { await sql(database, `update accounts set settings = jsonb_set(settings, array[${text(key)}], ${text(JSON.stringify(value))}::jsonb) where name = ${text(customer)} returning name`); },
  tell: async ({ kind, customer, text: words, url }, { database }) => { await sql(database, `insert into engineer_log (kind, customer, words, url) values (${text(kind)}, ${text(customer)}, ${text(words)}, ${text(url || "")}) returning kind`); },
};
if (require.main === module) require("../../engine/connect").open(module.exports.connect).then(async ({ database, close }) => {
  await sql(database, "create table if not exists accounts (name text primary key, settings jsonb not null)"); await sql(database, "create table if not exists engineer_log (at timestamptz default now(), kind text, customer text, words text, url text)");
  for (const [name, s] of Object.entries(shop.customers)) await sql(database, `insert into accounts values (${text(name)}, ${text(JSON.stringify(name === "harbour-market" ? { ...s, interpretNumericEntities: true } : s))}) on conflict do nothing`);
  console.log("Made accounts and engineer_log."); await close(); }).catch(e => { console.error(e.message); process.exit(1); });
