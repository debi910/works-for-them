// https://github.com/date-fns/date-fns/issues/1571
const PEOPLE = { latin: ["Anna Reed", "Ben Cole", "Cara Holt", "Dan Webb"], accented: ["Jüri Mägi", "Õnne Sepp", "Külli Pärn", "Märt Öpik"] };
exports.screen = (env, lib) => {
  const { parse, format, isValid } = lib(), names = { et: "et", en: "en-GB", de: "de", fr: "fr", fi: "fi" }, locale = lib("locale/" + (names[env.locale.split("-")[0]] || "en-GB"));
  const born = [new Date(1984, 2, 9), new Date(1991, 5, 23), new Date(1978, 10, 2), new Date(2003, 0, 17)].slice(0, env.screenWidth < 600 ? 3 : 4), who = PEOPLE[env.nameStyle] || PEOPLE.latin;
  const rows = born.map((d, i) => { const text = format(d, "d MMMM yyyy", { locale }), read = parse(text, "d MMMM yyyy", new Date(env.now), { locale });
    return { ok: isValid(read), line: `${who[i]}, born "${text}": ${isValid(read) ? "saved " + new Intl.DateTimeFormat(env.locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(read) : "skipped, date not understood"}` }; });
  const ok = rows.filter(r => r.ok).length;
  return ["Import clients from spreadsheet", ...rows.map(r => r.line), `Imported: ${ok} of ${rows.length}`, `Clients now: ${new Intl.NumberFormat(env.locale).format(env.clientCount + ok)}`];
};
