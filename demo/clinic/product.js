// The clinic app, as the engineer sees it: settings, customers and screens. The app and its customers are invented.
const app = require("./app"), customers = require("./customers");
module.exports = {
  about: "a clinic booking app",
  ours: app.DEFAULTS,
  customers: Object.fromEntries(Object.entries(customers).map(([k, c]) => [k, c])),
  screens: Object.fromEntries(app.WORKFLOWS.map(w => [w, settings => app.run(w, settings)])),
  canAsk: { network: "use a stable connection when you take a payment", screenWidth: "open that screen on a computer, not a phone" },   // nobody can switch these for the customer, so we ask
  files: ["app.js"],   // the code the engineer may change
  words: { "now=2026-10-24T09:00:00Z": "the clocks changing that night", "now=2026-10-31T13:00:00Z": "the clocks changing that night", "currency=KWD": "Kuwaiti dinars", "network=flaky": "a weak connection", "clientCount=5000": "5,000 clients", "clientCount=2400": "2,400 clients", "weekStart=saturday": "weeks that start on Saturday", "weekStart=sunday": "weeks that start on Sunday", "clock=12h": "a 12-hour clock", "network=slow": "a slow connection", weekStart: "the day their week starts", network: "their connection", clock: "their clock", now: "the time it is there", timezone: "their time zone", locale: "their language", currency: "their currency", nameStyle: "names in their alphabet", screenWidth: "a phone screen", accountSince: "how long they've been a customer", tax: "their tax rules", branches: "their number of branches", role: "their role", clientCount: "their number of clients", export_spreadsheet: "Exporting the client list", week_calendar: "The week calendar", book_appointment: "Booking an appointment", todays_appointments: "Today's list", invoice: "The invoice", monthly_report: "The monthly report", import_spreadsheet: "Importing a client list", find_client: "Finding a client", reminder_message: "The reminder", take_payment: "Taking a payment" },
};
