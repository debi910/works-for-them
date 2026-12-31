// The clinic app, as the engineer sees it: settings, customers and screens. The app and its customers are invented.
const app = require("./app"), customers = require("./customers");
module.exports = {
  about: "a clinic booking app",
  ours: app.DEFAULTS,
  customers: Object.fromEntries(Object.entries(customers).map(([k, c]) => [k, c])),
  screens: Object.fromEntries(app.WORKFLOWS.map(w => [w, settings => app.run(w, settings)])),
  canAsk: { network: "use a stable connection when you take a payment" },   // nobody can switch this for the customer, so we ask
  files: ["app.js"],   // the code the engineer may change
  words: { "currency=KWD": "Kuwaiti dinars", "network=flaky": "a weak connection", take_payment: "Taking a payment" },
};
