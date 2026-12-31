// The customers' own systems, which we can't change: their sign-in server, their spreadsheets, their shop, and the contacts service.
const jwt = require("jsonwebtoken"), { createHmac } = require("crypto");
const NOW = Date.parse("2026-12-31T08:30:00Z") / 1000, SHARED = "demo-only", mac = text => createHmac("sha256", SHARED).update(text).digest("hex");
// their sign-in server signs a token, using its own clock
const signInServer = s => { const t = NOW + s.clockAhead; return jwt.sign({ name: "Priya Nair", iat: t, nbf: t, exp: t + 300 }, SHARED); };
// the file they get from "Save as CSV"
const spreadsheet = s => { const rows = [["Name", "Email", "Company"], ["Anna Keller", "anna@keller.example", "Keller, Sons and Co"], ["Jonas Weber", "jonas@weber.example", "Weber"], ["Mia Schulz", "mia@schulz.example", "Schulz"]], excel = s.spreadsheet === "Excel in German", mark = excel ? ";" : ","; return (excel ? "\ufeff" : "") + rows.map(r => r.map(v => v.includes(mark) ? `"${v}"` : v).join(mark)).join(excel ? "\r\n" : "\n"); };
// their shop sends us each new order, with a signature over the exact text it sent
const order = s => { const o = { id: 4107, customer: "Zoë Lind", total: 129.5 }, raw = s.ordersFrom === "Python" ? '{"id": 4107, "customer": "Zo\\u00eb Lind", "total": 129.5}' : JSON.stringify(o); return { raw, body: JSON.parse(raw), signature: mac(raw) }; };
// the contacts service: 100 contacts a page, and a limit on requests a minute that depends on their plan
const contactsService = s => { let clock = 0, used = 0; const limit = s.plan === "Starter" ? 5 : 50; return { wait(seconds) { clock += seconds; if (clock >= 60) { clock = 0; used = 0; } }, page(n) { if (used >= limit) return { status: 429, retryAfter: 60, contacts: [] }; used++; const from = (n - 1) * 100; return { status: 200, contacts: Array.from({ length: Math.max(0, Math.min(100, s.contacts - from)) }, (_, i) => `Contact ${from + i + 1}`) }; } }; };
// the address they type in when they invite someone
const teammate = s => s.teamEmails === "shared inbox" ? "office+sales@team.example" : "sam@team.example";
module.exports = { teammate, NOW, SHARED, mac, signInServer, spreadsheet, order, contactsService };
