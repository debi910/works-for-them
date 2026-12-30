// https://github.com/date-fns/date-fns/issues/1640
const PEOPLE = { latin: ["Anna Reed", "Ben Cole", "Cara Holt"], punctuated: ["Aoife O'Brien", "Jean-Luc Marchand", "Mary Ann D'Souza"] };
exports.screen = (env, lib) => {
  const { formatISO } = lib(), base = Date.parse(env.now), who = PEOPLE[env.nameStyle] || PEOPLE.latin, digits = new Intl.NumberFormat("en", { style: "currency", currency: env.currency }).resolvedOptions().maximumFractionDigits;
  const rows = who.map((n, i) => [n, formatISO(new Date(base - (i + 1) * 5400e3)), (45.5 + i * 20).toFixed(digits)]), good = rows.filter(r => !Number.isNaN(Date.parse(r[1]))).length;
  return ["Export payments", "File: payments.csv", "Name,Paid at,Amount in " + env.currency, ...rows.map(r => r.join(",")), `Rows accepted by the accounts program: ${good} of ${rows.length}`,
    `Made ${new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, dateStyle: "medium", timeStyle: "short", hour12: env.clock === "12h" }).format(new Date(base))}`];
};
