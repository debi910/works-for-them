// https://github.com/adobe/react-spectrum/issues/10936
exports.screen = (env, lib) => {
  const { NumberParser } = lib(), due = 1250.5, opts = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  if (env.role === "viewer") return ["You need the owner or staff role to take payments."];
  const money = x => new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency, ...opts }).format(x);
  const box = new Intl.NumberFormat(env.locale, opts).format(due), read = new NumberParser(env.locale, opts).parse(box);
  const time = new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(new Date(env.now));
  return ["Take payment: Dental crown", `Amount due: ${money(due)}`, ...(env.network === "slow" ? ["Working on it, please wait..."] : []), `Amount box: ${box}`, `Card charged: ${money(read)}`,
    `Payment received at ${time}`, read > due ? `Overpaid by ${money(read - due)}` : "Balance left: " + money(due - read)];
};
