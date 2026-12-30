// https://github.com/date-fns/date-fns/issues/2307
exports.screen = (env, lib) => {
  const { formatDistanceStrict } = lib(), now = new Date(env.now), at = (d, h) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h);
  const money = x => new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency }).format(x);
  const show = d => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(d);
  const came = at(-1, 21), left = at(0, 7), stay = formatDistanceStrict(left, came, { unit: "hour" }), care = parseInt(stay, 10) * 30, sum = care + 85, tax = env.tax === "included" ? sum - sum / 1.2 : sum * 0.2;
  return ["Invoice 2088: overnight stay", `Arrived: ${show(came)}`, `Left: ${show(left)}`, `Night nurse, ${stay} at ${money(30)}: ${money(care)}`, `Room: ${money(85)}`,
    `${env.tax === "included" ? "Prices include tax of" : "Tax 20%"}: ${money(tax)}`, `Total to pay: ${money(env.tax === "included" ? sum : sum + tax)}`];
};
