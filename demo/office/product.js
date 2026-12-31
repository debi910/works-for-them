// A sales app for businesses. The app and its customers are invented. Each fault is a common one, and it happens inside real packages or Node itself:
// the sources are in the README, under "Everyday problems".
const app = require("./app");
module.exports = {
  about: "a sales app for businesses",
  ours: { signIn: "password", clockAhead: 0, spreadsheet: "Google Sheets", ordersFrom: "Node.js", contacts: 60, plan: "Business", teamEmails: "one each", language: "en-GB", timezone: "Europe/London" },
  customers: {
    mumbai_motors: { signIn: "company sign-in", clockAhead: 40, spreadsheet: "Google Sheets", ordersFrom: "Node.js", contacts: 340, plan: "Business", teamEmails: "one each", language: "en-IN", timezone: "Asia/Kolkata" },
    munich_tools: { signIn: "company sign-in", clockAhead: 0, spreadsheet: "Excel in German", ordersFrom: "Node.js", contacts: 410, plan: "Starter", teamEmails: "one each", language: "de-DE", timezone: "Europe/Berlin" },
    seoul_games: { signIn: "password", clockAhead: 25, spreadsheet: "Google Sheets", ordersFrom: "Python", contacts: 900, plan: "Business", teamEmails: "one each", language: "ko-KR", timezone: "Asia/Seoul" },
    nairobi_farms: { signIn: "password", clockAhead: 10, spreadsheet: "Google Sheets", ordersFrom: "Node.js", contacts: 2400, plan: "Starter", teamEmails: "one each", language: "en-KE", timezone: "Africa/Nairobi" },
    oslo_energy: { signIn: "company sign-in", clockAhead: 0, spreadsheet: "Google Sheets", ordersFrom: "Node.js", contacts: 220, plan: "Starter", teamEmails: "shared inbox", language: "nb-NO", timezone: "Europe/Oslo" },
    chicago_freight: { signIn: "company sign-in", clockAhead: 0, spreadsheet: "Google Sheets", ordersFrom: "Node.js", contacts: 3000, plan: "Business", teamEmails: "one each", language: "en-US", timezone: "America/Chicago" },
  },
  screens: { "Sign in": app.signIn, "Import contacts": app.importContacts, "New order": app.newOrder, "Contacts": app.contacts, "Invitation": app.invite, "Today": app.today },
  dependencies: ["csv-parse", "jsonwebtoken"],
  files: ["app.js"],
  reads: ["world.js"],   // code the engineer may read but not change
  words: { "Sign in": "Signing in", "Import contacts": "Importing contacts", "New order": "Receiving an order", Contacts: "The contacts list", Invitation: "Opening an invitation", Today: "The front screen",
    "signIn=company sign-in": "company sign-in", clockAhead: "a sign-in server whose clock runs ahead", "spreadsheet=Excel in German": "a file from German Excel", "ordersFrom=Python": "orders sent from Python", contacts: "a long contacts list", "plan=Starter": "the Starter plan", "teamEmails=shared inbox": "a plus sign in the email address", language: "their language", timezone: "their time zone" },
};
