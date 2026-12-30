// https://github.com/moment/moment-timezone/issues/593
const PEOPLE = { latin: "Anna Reed", accented: "Joëlle Abi Nader", arabic: "ليلى حسن" };
exports.screen = (env, lib) => {
  const moment = lib(), now = moment(env.now).tz(env.timezone), start = now.clone().startOf("day").add(1, "day").hour(10), end = start.clone().add(45, "minutes");
  const day = m => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(m.toDate());
  const time = m => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(m.toDate());
  return ["Booking confirmed", `Client: ${PEOPLE[env.nameStyle] || PEOPLE.latin}`, "Requested: tomorrow morning", `Date: ${day(start)}`, `Time: ${time(start)} to ${time(end)}`, `Today is ${day(now)}`,
    `Deposit: ${new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency }).format(20)}`];
};
