// https://github.com/moment/luxon/issues/1403
exports.screen = (env, lib) => {
  const { Duration, Settings } = lib(); Settings.defaultLocale = env.locale;
  const at = (h, m) => Duration.fromObject({ hours: h, minutes: m }).toISOTime({ suppressMilliseconds: true, suppressSeconds: true });
  const rows = [["Consultation", at(0, 30)], ["Cleaning", at(0, 45)], ["Surgery", at(1, 30)]], good = rows.filter(r => /^\d\d:\d\d$/.test(r[1])).length;
  return ["Export services", "File: services.csv", "Service,Length", ...rows.map(r => r.join(",")), `Rows accepted by the partner program: ${good} of ${rows.length}`,
    `Made ${new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, dateStyle: "medium", timeStyle: "short", hour12: env.clock === "12h" }).format(new Date(env.now))}`];
};
