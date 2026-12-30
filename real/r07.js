// https://github.com/kelektiv/node-cron/issues/563
exports.screen = (env, lib) => {
  const { CronTime } = lib(), rule = new CronTime("30 2 * * *", env.timezone), runs = [new Date(env.now)];
  for (let i = 0; i < 3; i++) runs.push(new Date(+rule._getNextDateFrom(runs[i], env.timezone)));
  const show = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(d);
  return ["Reminder messages", "Every night: text the clients who are booked for that day", `Now: ${show(runs[0])}`, ...runs.slice(1, env.screenWidth < 600 ? 3 : 4).map((d, i) => `${i ? "Then" : "Next send"}: ${show(d)}`),
    `Clients with a phone number: ${new Intl.NumberFormat(env.locale).format(env.clientCount)}`, env.role === "staff" ? "Ask the owner to change this rule" : "Edit rule"];
};
