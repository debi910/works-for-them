// https://github.com/iamkun/dayjs/issues/1030
exports.screen = (env, lib) => {
  const dayjs = lib(); dayjs.extend(lib("plugin/weekOfYear"));
  const names = { nl: "nl", en: "en-gb", fr: "fr", sv: "sv" }, locale = lib("locale/" + (names[env.locale.split("-")[0]] || "en-gb"));
  const now = dayjs(env.now).locale(locale), monday = now.subtract((now.day() + 6) % 7, "day").startOf("day");
  const day = d => new Intl.DateTimeFormat(env.locale, { weekday: "short", day: "numeric", month: "short" }).format(d.toDate());
  const days = [0, 1, 2, 3, 4].map(i => monday.add(i, "day")).filter(d => env.screenWidth >= 600 || d.isSame(now, "day"));
  return ["Week calendar", `Week ${now.week()}, ${new Intl.DateTimeFormat(env.locale, { month: "long", year: "numeric" }).format(now.toDate())}`, ...days.map((d, i) => `${day(d)}: ${[6, 4, 7, 5, 3][i]} bookings${d.isSame(now, "day") ? "  (today)" : ""}`),
    ...(env.branches > 1 ? [`Showing branch 1 of ${env.branches}`] : [])];
};
