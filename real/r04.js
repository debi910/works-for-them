// https://github.com/iamkun/dayjs/issues/1941
const PEOPLE = { latin: ["Anna Reed", "Ben Cole", "Cara Holt", "Dan Webb", "Ella Shaw"], arabic: ["ليلى حسن", "عمر خالد", "سارة علي", "يوسف نور", "هدى سمير"] };
exports.screen = (env, lib) => {
  const dayjs = lib(), names = { ar: "ar-sa", en: "en-gb", fr: "fr", de: "de" }, locale = lib("locale/" + (names[env.locale.split("-")[0]] || "en-gb")), who = PEOPLE[env.nameStyle] || PEOPLE.latin;
  const today = dayjs(env.now).startOf("day"), slots = [[9, 0], [10, 30], [13, 15], [16, 0], [17, 45]];
  const lines = slots.map(([h, m], i) => `${today.hour(h).minute(m).locale(locale).format(env.clock === "12h" ? "h:mm A" : "HH:mm")}  ${who[i]}`);
  return [`Appointments for ${new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(env.now))}`, ...lines, `${lines.length} appointments today`, `Branches: ${env.branches}`];
};
