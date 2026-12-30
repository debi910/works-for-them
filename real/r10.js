// https://github.com/moment/moment-timezone/issues/1008
const PEOPLE = { latin: ["Anna Reed", "Ben Cole", "Cara Holt", "Dan Webb"], arabic: ["رنا عيسى", "سامر حداد", "لينا قاسم", "زيد منصور"] };
exports.screen = (env, lib) => {
  const moment = lib(), day = new Date(env.now).toISOString().slice(0, 10), who = PEOPLE[env.nameStyle] || PEOPLE.latin;
  const booked = ["07:00", "08:30", "11:15", "13:00"].map(t => moment.utc(`${day}T${t}:00Z`)), show = m => m.tz(env.timezone).format(env.clock === "12h" ? "h:mm A" : "HH:mm");
  const now = new Date(env.now), fmt = o => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, ...o }).format(now);
  return [`Appointments for ${fmt({ weekday: "short", day: "numeric", month: "short", year: "numeric" })}`, `Clock: ${fmt({ hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" })}`,
    ...booked.map((m, i) => `${show(m)}  ${who[i]}`), `${booked.length} appointments today`, `Branch 1 of ${env.branches}`];
};
