// https://github.com/hustcc/timeago.js/issues/100
const PEOPLE = { latin: ["Anna Reed", "Ben Cole", "Cara Holt"], accented: ["Łukasz Żak", "Zofia Wiśniewska", "Paweł Dąbek"] };
exports.screen = (env, lib) => {
  const timeago = lib(), lang = env.locale.startsWith("pl") ? "pl" : "en"; timeago.register("pl", lib("locales/pl"));
  const now = new Date(env.now), open = new Date(env.now); open.setHours(8, 0, 0, 0);
  const who = PEOPLE[env.nameStyle] || PEOPLE.latin, seen = [open, new Date(now - 2 * 864e5), new Date(now - 15 * 864e5)], ago = d => timeago(now).format(d, lang);
  return ["Find client", `Search: ${who[0]}`, "Found: 1", `Last online booking: ${ago(seen[0])}`, "Recently seen:", ...who.slice(1).map((n, i) => `${n}, ${ago(seen[i + 1])}`),
    `Clients: ${new Intl.NumberFormat(env.locale).format(env.clientCount)}`, `Time now: ${new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(now)}`];
};
