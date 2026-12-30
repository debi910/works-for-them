// https://github.com/date-fns/date-fns/issues/1682
exports.screen = (env, lib) => {
  const { add } = lib(), start = new Date(env.now), show = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(d);
  const checks = [1, 2, 3].map(hours => add(start, { hours })), money = new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency }).format(95);
  return ["Booking confirmed: emergency visit", `Date: ${new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(start)}`, `Arrived: ${show(start)}`,
    ...checks.map((d, i) => `Check ${i + 1}: ${show(d)}`), `Minutes until first check: ${Math.round((checks[0] - start) / 60e3)}`, `Price: ${money}`];
};
