// Clinic booking app. run(workflow, env) returns the text a person would see on screen.
// Every function reads the customer's setup from `env`; nothing here depends on the machine it runs on.
const DEFAULTS = { now: "2026-12-15T10:00:00Z", timezone: "Europe/London", locale: "en-GB", clock: "24h", weekStart: "monday",
  currency: "GBP", tax: "added on top", screenWidth: 1440, network: "fast", role: "owner", clientCount: 40, nameStyle: "latin",
  accountSince: 2025, branches: 1 };
const NAMES = { latin: ["Anna Reed", "Ben Cole", "Cara Holt", "Dan Webb", "Ella Shaw"], accented: ["Ângela Souza", "Émile Roy", "José Nuñez", "Zoë Brandt", "Öykü Ak"],
  cjk: ["佐藤 花子", "鈴木 一郎", "高橋 美咲", "田中 健", "伊藤 蓮"], arabic: ["ليلى حسن", "عمر خالد", "سارة علي", "يوسف نور", "هدى سمير"],
  punctuated: ["Aoife O'Brien", "Jean-Luc Marchand", "Smith, Paula", "Mary Ann D'Souza", "Lee \"Buddy\" Park"] };
const SERVICES = [["Check-up", 45.5], ["Cleaning", 80], ["X-ray", 33.25]];
const HOUR = 3600e3, DAY = 24 * HOUR;

// ---------- dates ----------
function parts(ms, tz) {
  const p = {}; for (const x of new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(ms))) p[x.type] = +x.value;
  return p;
}
function toUtc(y, m, d, h, min, tz) { // local wall time to an instant
  const want = Date.UTC(y, m - 1, d, h, min); let guess = want;
  for (let i = 0; i < 3; i++) { const p = parts(guess, tz); guess += Math.round((want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)) / (HOUR / 2)) * (HOUR / 2); }
  return guess;
}
const fmtDate = (ms, env) => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(ms));
const fmtTime = (ms, env) => new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }).format(new Date(ms));
const localDay = (ms, env) => { const p = parts(ms, env.timezone); return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`; };
const nowMs = env => Date.parse(env.now);
function atLocal(env, dayOffset, h, min = 0) { const p = parts(nowMs(env), env.timezone); return toUtc(p.year, p.month, p.day + dayOffset, h, min, env.timezone); }

// ---------- money ----------
const decimals = env => new Intl.NumberFormat("en", { style: "currency", currency: env.currency }).resolvedOptions().maximumFractionDigits;
const round = (x, env) => { const f = 10 ** decimals(env); return Math.round((x + Number.EPSILON) * f) / f; };
const money = (x, env) => new Intl.NumberFormat(env.locale, { style: "currency", currency: env.currency }).format(x);
const plain = (x, env) => new Intl.NumberFormat(env.locale, { minimumFractionDigits: decimals(env), maximumFractionDigits: decimals(env), useGrouping: false }).format(x);
const decimalMark = env => (new Intl.NumberFormat(env.locale, { minimumFractionDigits: 1 }).formatToParts(1.5).find(p => p.type === "decimal") || { value: "." }).value;

// ---------- data ----------
function clients(env) {
  const base = NAMES[env.nameStyle], out = [];
  for (let i = 0; i < env.clientCount; i++) out.push({ id: i + 1, name: base[i % 5] + (i < 5 ? "" : " " + (i + 1)),
    phone: env.accountSince < 2021 && i % 4 === 1 ? null : "555-" + String(1000 + i), branch: (i % env.branches) + 1 }); // accounts before 2021 have clients without a phone
  return out;
}
const listFmt = (rows, env, n) => rows.slice(0, env.screenWidth < 600 ? Math.min(3, n) : n);

// ---------- workflows ----------
const W = {
  book_appointment(env) { // book the first client for tomorrow at 09:00, clinic time, for 30 minutes
    const c = clients(env)[0], start = atLocal(env, 1, 9), end = start + HOUR / 2;
    return ["Booking confirmed", `Client: ${c.name}`, `Requested: tomorrow, 09:00 (${env.timezone})`, `Date: ${fmtDate(start, env)}`, `Time: ${fmtTime(start, env)} to ${fmtTime(end, env)}`, `Today is ${fmtDate(nowMs(env), env)}`];
  },
  todays_appointments(env) {
    const cs = clients(env), slots = [[-1, 23, 30], [0, 0, 30], [0, 9, 0], [0, 14, 15], [0, 23, 0], [1, 0, 15]];
    const mine = slots.map(([d, h, m], i) => ({ at: atLocal(env, d, h, m), c: cs[i % cs.length] })).filter(a => localDay(a.at, env) === localDay(nowMs(env), env)).sort((a, b) => a.at - b.at);
    return [`Appointments for ${fmtDate(nowMs(env), env)}`, ...mine.map(a => `${env.screenWidth < 600 ? fmtTime(a.at, env).slice(0, 5) : fmtTime(a.at, env)}  ${a.c.name}`), `${mine.length} appointments today`];
  },
  invoice(env) { // three services, tax 20%
    const lines = SERVICES.map(([n, p]) => [n, round(p, env)]), sum = round(lines.reduce((a, l) => a + l[1], 0), env);
    const tax = env.tax === "included" ? round(sum - sum / 1.2, env) : round(sum * 0.2, env), total = env.tax === "included" ? sum : round(sum + tax, env);
    return ["Invoice 1042", `For: ${clients(env)[2].name}`, ...lines.map(l => `${l[0]}: ${money(l[1], env)}`), `${env.tax === "included" ? "Prices include tax of" : "Tax 20%"}: ${money(tax, env)}`, `Total to pay: ${money(total, env)}`];
  },
  monthly_report(env) { // payments taken this calendar month, in clinic time
    const p = parts(nowMs(env), env.timezone), first = toUtc(p.year, p.month, 1, 0, 0, env.timezone), next = toUtc(p.year, p.month + 1, 1, 0, 0, env.timezone);
    const pays = [[first - HOUR, 70], [first + HOUR / 2, 40], [first + 9 * DAY, 120], [next - HOUR, 60], [next + HOUR / 2, 90]];
    const inMonth = pays.filter(([t]) => t >= first && t < next), title = new Intl.DateTimeFormat(env.locale, { timeZone: env.timezone, month: "long", year: "numeric" }).format(new Date(nowMs(env)));
    if (env.role === "viewer") return [`Report for ${title}`, "You need the owner or staff role to see payments."];
    return [`Report for ${title}`, ...inMonth.map(([t, a]) => `${fmtDate(t, env)} ${fmtTime(t, env)}: ${money(a, env)}`), `Payments: ${inMonth.length}`, `Total: ${money(inMonth.reduce((s, x) => s + x[1], 0), env)}`];
  },
  export_spreadsheet(env) { // file separator is ; where the decimal mark is a comma
    const sep = decimalMark(env) === "," ? ";" : ",", q = s => /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    const rows = clients(env).slice(0, 5).map((c, i) => [q(c.name), c.phone || "no phone", plain(round(100.5 + i * 12.25, env), env)].join(sep));
    return ["File: clients.csv (showing first 5 rows)", ["Name", "Phone", "Balance"].join(sep), ...rows, `Rows in file: ${clients(env).slice(0, 1000).length}`];
  },
  import_spreadsheet(env) { // the customer's own file, written the way their spreadsheet program writes numbers
    const typed = [1250.5, 75.25, 300].map(x => round(x, env)), text = typed.map(x => new Intl.NumberFormat(env.locale, { minimumFractionDigits: decimals(env), numberingSystem: "latn" }).format(x));
    const mark = decimalMark(env), read = text.map(t => +[...t].filter(ch => /\d/.test(ch) || ch === mark).join("").replace(mark, "."));
    const cs = clients(env);
    return ["Import finished", ...text.map((t, i) => `File says "${t}" for ${cs[i].name}: imported ${money(read[i], env)}`), `Imported total: ${money(read.reduce((a, b) => a + b, 0), env)}`];
  },
  find_client(env) { // search the last-added client by full name, ignoring case
    const cs = clients(env), target = cs[cs.length - 1], hits = cs.filter(c => c.name.toLocaleLowerCase(env.locale) === target.name.toLocaleLowerCase(env.locale));
    const az = [...cs.slice(0, 5)].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return [`Search: ${target.name}`, `Found: ${hits.length}`, ...hits.map(c => `${c.name}, ${c.phone || "no phone"}, branch ${c.branch}`), "First five clients, A to Z:", ...listFmt(az, env, 5).map(c => c.name), env.screenWidth < 600 ? "Tap to show more" : "", `Clients: ${env.clientCount}`].filter(Boolean);
  },
  reminder_message(env) { // sent the day before; clients without a phone get an email instead
    const c = clients(env)[1], at = atLocal(env, 1, 16, 30);
    return [c.phone ? `SMS to ${c.phone}` : "Email (client has no phone number)", `Hello ${c.name}, this is a reminder of your appointment on ${fmtDate(at, env)} at ${fmtTime(at, env)}.`, `Queued ${fmtDate(nowMs(env), env)} ${fmtTime(nowMs(env), env)}`];
  },
  take_payment(env) { // the button is locked while waiting; a retry reuses the same payment reference
    const amount = round(80, env), tries = env.network === "flaky" ? 2 : 1, charges = new Map();
    for (let i = 0; i < tries; i++) charges.set("pay-7001", i === 0 ? amount : Math.round(amount * 100) / 10 ** decimals(env));
    const log = env.network === "slow" ? ["Working on it, please wait..."] : env.network === "flaky" ? ["Connection lost, trying again..."] : [];
    if (env.role === "viewer") return ["You need the owner or staff role to take payments."];
    return ["Take payment: Cleaning", `Amount: ${money(amount, env)}`, ...log, `Payment received at ${fmtTime(nowMs(env), env)}`, `Charges on card: ${charges.size}`, `Card charged: ${money([...charges.values()].reduce((a, b) => a + b, 0), env)}`];
  },
  week_calendar(env) { // this week, with opening hours and bookings per branch
    const p = parts(nowMs(env), env.timezone), dow = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(), first = { monday: 1, sunday: 0, saturday: 6 }[env.weekStart];
    const back = (dow - first + 7) % 7, days = [...Array(7)].map((_, i) => atLocal(env, i - back, 12));
    const shown = env.screenWidth < 600 ? days.filter(d => localDay(d, env) === localDay(nowMs(env), env)) : days;
    return ["Week calendar", ...shown.map(d => `${fmtDate(d, env)}${localDay(d, env) === localDay(nowMs(env), env) ? "  (today)" : ""}`), `Open ${fmtTime(atLocal(env, 0, 8), env)} to ${fmtTime(atLocal(env, 0, 18), env)}`, ...[...Array(env.screenWidth < 600 ? 1 : env.branches)].map((_, b) => `Branch ${b + 1}: ${(b + 1) * 4} bookings`), env.screenWidth < 600 ? "Swipe for other days" : ""].filter(Boolean);
  },
};
function run(workflow, env) { const e = { ...DEFAULTS, ...env }; try { return W[workflow](e).join("\n"); } catch (err) { return "Something went wrong. Please try again.\n(" + err.message + ")"; } }
module.exports = { run, DEFAULTS, WORKFLOWS: Object.keys(W) };
