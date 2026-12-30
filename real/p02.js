// https://github.com/date-fns/date-fns/issues/3133
const PEOPLE = { latin: ["Anna Reed", "Ben Cole", "Cara Holt"], accented: ["Åsa Öberg", "Göran Ström", "Märta Sjö"] };
exports.screen = (env, lib) => {
  const { parse, format, isValid } = lib(), locale = lib("locale/" + (env.locale.startsWith("sv") ? "sv" : "en-GB")), who = PEOPLE[env.nameStyle] || PEOPLE.latin;
  const rows = [new Date(2026, 1, 3), new Date(2026, 6, 14), new Date(2026, 9, 28)].map((d, i) => { const text = format(d, "d MMM y", { locale }), read = parse(text, "d MMM y", new Date(env.now), { locale });
    return [isValid(read), `${who[i]}, last visit "${text}": ${isValid(read) ? "saved " + new Intl.DateTimeFormat(env.locale, { dateStyle: "short" }).format(read) : "skipped, date not understood"}`]; });
  const ok = rows.filter(r => r[0]).length;
  return ["Import clients from spreadsheet", ...rows.map(r => r[1]), `Imported: ${ok} of ${rows.length}`, `Clients now: ${new Intl.NumberFormat(env.locale).format(env.clientCount + ok)}`];
};
