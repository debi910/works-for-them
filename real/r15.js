// https://github.com/bradymholt/cRonstrue/issues/303
exports.screen = (env, lib) => {
  const cronstrue = lib("i18n"), lang = { pt: "pt_BR", fr: "fr", de: "de" }[env.locale.split("-")[0]] || "en", now = new Date(env.now);
  const fmt = (d, o) => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, ...o }).format(d), money = x => new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency }).format(x);
  const sent = cronstrue.toString("30 18 * * 5", { locale: lang, ...(lang === "en" ? { use24HourTimeFormat: env.clock === "24h" } : {}) });
  if (env.role === "viewer") return ["Monthly report", "You need the owner or staff role to see payments."];
  return [`Report for ${fmt(now, { month: "long", year: "numeric" })}`, "Payments: 3", `Total: ${money(1240.5)}`, `Average: ${money(413.5)}`, `Sent by email: ${sent}`,
    `Last opened: ${fmt(now, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" })}`, ...(env.branches > 1 ? [`Branches included: ${env.branches}`] : [])];
};
