// https://github.com/moment/luxon/issues/398
exports.screen = (env, lib) => {
  const { DateTime } = lib(), now = DateTime.fromISO(env.now, { zone: env.timezone }), today = now.startOf("day"), before = now.minus({ days: 1 });
  if (env.role === "viewer") return ["Daily takings", "You need the owner or staff role to see payments."];
  const money = x => new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency }).format(x);
  const day = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short" }).format(d.toJSDate());
  const paid = [[before.set({ hour: 10, minute: 15 }), 60], [before.set({ hour: 16, minute: 40 }), 45], [today.plus({ minutes: 25 }), 150], [today.plus({ hours: 8 }), 80]];
  const from = before.startOf("day"), to = before.endOf("day"), sum = rows => rows.reduce((a, r) => a + r[1], 0);
  const old = paid.filter(([t]) => t >= from && t <= to), fresh = paid.filter(([t]) => t >= today);
  return ["Monthly report: daily takings", `${day(before)}: ${old.length} payments, ${money(sum(old))}`, `${day(now)}: ${fresh.length} payments, ${money(sum(fresh))}`,
    `Payments in the list: ${paid.length}`, `Both days together: ${money(sum(old) + sum(fresh))}`, `Money in the bank: ${money(sum(paid))}`];
};
