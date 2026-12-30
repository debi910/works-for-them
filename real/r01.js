// https://github.com/Hexagon/croner/issues/499
const PEOPLE = { latin: ["Nora Finch", "Owen Tate", "Priya Nair", "Sam Boyle"], accented: ["Chloé Gagnon", "Noël Tremblay", "Maëlle Roy", "René Côté"] };
exports.screen = (env, lib) => {
  const { Cron } = lib(), now = new Date(env.now), who = PEOPLE[env.nameStyle] || PEOPLE.latin;
  const day = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short" }).format(d);
  const time = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(d);
  const visits = new Cron("0 17 * * *", { timezone: env.timezone, paused: true });
  const texts = new Cron("0 17 * * *", { timezone: env.timezone, paused: true, dayOffset: -1 });
  const sends = texts.nextRuns(4, now), first = visits.nextRuns(1, sends[0])[0];
  return ["Reminder messages", `Rule: text each client the day before, at ${time(first)}`, ...sends.map((d, i) => `${who[i]}: text goes out ${day(d)} ${time(d)}`),
    `Sending from ${env.branches} ${env.branches === 1 ? "branch" : "branches"}`, `List made ${day(now)} ${time(now)}`];
};
