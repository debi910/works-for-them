// https://github.com/harrisiirak/cron-parser/issues/404
exports.screen = (env, lib) => {
  const { CronExpressionParser } = lib(), now = new Date(env.now), on = d => new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
  const day = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short" }).format(d);
  const time = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(d);
  const rows = (env.screenWidth < 600 ? [1, 2] : [1, 2, 3]).map(n => {
    const plan = CronExpressionParser.parse("0 10 * * *", { currentDate: new Date(on(n) - 1), endDate: new Date(on(n + 1) - 1), tz: env.timezone });
    return `${day(on(n))}: ${plan.hasNext() ? `${time(plan.next().toDate())}, 8 places free` : "no free places"}`; });
  return ["Book appointment: puppy class", `Today is ${day(now)}`, ...rows, ...(env.network === "slow" ? ["Loading more days..."] : []), `Price: ${new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency }).format(65)}`];
};
