// https://github.com/i18next/i18next/issues/1607
const PEOPLE = { latin: ["Anna Reed", "Ben Cole", "Cara Holt", "Anna Lowe", "Anna Page"], accented: ["Әлия Сейіт", "Ғани Омар", "Үміт Қасым", "Әлия Нұрлан", "Әлия Төлеу"] };
const TEXT = { en: { found: "1 client found", found_plural: "{{count}} clients found", booked: "1 booking this week", booked_plural: "{{count}} bookings this week" },
  kk: { found: "Бір клиент табылды", found_plural: "{{count}} клиент табылды", booked: "Осы аптада бір жазылу бар", booked_plural: "Осы аптада {{count}} жазылу бар" } };
exports.screen = (env, lib) => {
  const lng = env.locale.split("-")[0] === "kk" ? "kk" : "en", i18n = lib().createInstance();
  i18n.init({ lng, fallbackLng: "en", initImmediate: false, resources: Object.fromEntries(Object.entries(TEXT).map(([k, v]) => [k, { translation: v }])) });
  const all = PEOPLE[env.nameStyle] || PEOPLE.latin, word = all[0].split(" ")[0], hits = all.filter(n => n.startsWith(word)), shown = hits.slice(0, env.screenWidth < 600 ? 2 : 5);
  return ["Find client", `Search: ${word}`, i18n.t("found", { count: hits.length }), ...shown.map((n, i) => `${n}, 555-10${20 + i}`), ...(shown.length < hits.length ? ["Tap to show more"] : []), i18n.t("booked", { count: 4 }), `Clients: ${new Intl.NumberFormat(env.locale).format(env.clientCount)}`];
};
