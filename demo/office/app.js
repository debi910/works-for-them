// A small sales app for businesses. Each screen returns the text its user sees.
const jwt = require("jsonwebtoken"), { parse } = require("csv-parse/sync"), world = require("./world");

function signIn(s) {
  if (s.signIn === "password") return "Welcome back, Priya Nair\nSigned in with a password";
  try {
    const who = jwt.verify(world.signInServer(s), world.SHARED, { algorithms: ["HS256"], clockTimestamp: world.NOW });
    return `Welcome back, ${who.name}\nSigned in through your company`;
  } catch (e) { return "We couldn't sign you in\nPlease ask your administrator for help"; }
}

function importContacts(s) {
  let rows;
  try { rows = parse(world.spreadsheet(s), { columns: true, skip_empty_lines: true }); } catch (e) { return "Import contacts\nWe couldn't read this file\n0 contacts added"; }
  const good = rows.filter(r => r.Email);
  return ["Import contacts", ...good.map(r => `${r.Name}, ${r.Company}`), `${good.length} contacts added`, ...(good.length < rows.length ? [`${rows.length - good.length} rows skipped because they have no email`] : [])].join("\n");
}

function newOrder(s) { // called by the customer's own shop
  const { body, raw, signature } = world.order(s);
  if (world.mac(JSON.stringify(body)) !== signature) return "Order refused\nThe signature doesn't match";
  return `Order ${body.id} from ${body.customer}\nTotal: ${body.total.toLocaleString(s.language, { minimumFractionDigits: 2 })}`;
}

function contacts(s) {
  const service = world.contactsService(s), all = [];
  for (let n = 1; ; n++) {
    const { status, contacts } = service.page(n);
    if (status !== 200 || !contacts.length) break;
    all.push(...contacts);
  }
  return `Contacts: ${all.length.toLocaleString(s.language)}\nUp to date`;
}

function invite(s) {
  const email = s.teamEmails === "shared inbox" ? "office+sales@team.example" : "sam@team.example", invited = [email];
  const link = `https://app.example/join?email=${email}&team=7`;
  const opened = new URL(link).searchParams.get("email");
  return invited.includes(opened) ? `Join the team as ${opened}` : `This invitation isn't for you\nWe have no invitation for ${opened}`;
}

function today(s) {
  const at = new Date(world.NOW * 1000).toLocaleString(s.language, { timeZone: s.timezone, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return `${at}\nPlan: ${s.plan}\nOpen deals: 12\nWon this month: ${(48250).toLocaleString(s.language)}`;
}

module.exports = { signIn, importContacts, newOrder, contacts, invite, today };
