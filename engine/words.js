// Plain words for settings, screens and customers, shared by the page and the handoff
const NAME = { now: "Date and time", timezone: "Time zone", locale: "Language", clock: "Clock", weekStart: "Week starts", currency: "Currency", tax: "Tax", screenWidth: "Screen width", network: "Connection", role: "Role", clientCount: "Clients", nameStyle: "Names", accountSince: "Customer since", branches: "Branches" };
const SCREEN = { book_appointment: "Booking", todays_appointments: "Today's list", invoice: "Invoice", monthly_report: "Monthly report", export_spreadsheet: "Export", import_spreadsheet: "Import", find_client: "Find client", reminder_message: "Reminder", take_payment: "Take payment", week_calendar: "Week calendar" };
const LANG = new Intl.DisplayNames("en", { type: "language", languageDisplay: "standard" });
const val = (k, v) => k === "now" ? new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(v)) + " UTC" : k === "screenWidth" ? v + " px" : k === "locale" ? LANG.of(new Intl.Locale(v).baseName) : k === "timezone" ? v.replace("Calcutta", "Kolkata") : k === "network" && v === "flaky" ? "weak" : k === "weekStart" ? v[0].toUpperCase() + v.slice(1) : String(v);
const title = n => n.split("_").map(x => x === "la" ? "LA" : x[0].toUpperCase() + x.slice(1)).join(" ");
const and = a => a.length > 2 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a.join(" and ");
// how each setting reads inside a sentence: "it breaks with ..."
const SAY = { now: v => `the date ${v}`, timezone: v => `the time zone ${v}`, locale: v => `the language ${v}`, clock: v => `a ${parseInt(v)}-hour clock`, weekStart: v => `weeks starting on ${v}`, currency: v => `the currency ${v}`, tax: v => `tax ${v}`, screenWidth: v => `a ${v} wide screen`, network: v => `a ${v} connection`, role: v => `the ${v} role`, clientCount: v => `${v} clients`, nameStyle: v => `${v} names`, accountSince: v => `an account from ${v}`, branches: v => `${v} branches` };
const cause = (ks, env) => and(ks.map(k => SAY[k](val(k, env[k]))));
module.exports = { NAME, SCREEN, val, title, and, cause };
