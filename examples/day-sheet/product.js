// A real bug that a stranger reported on 29 December 2026, in Day.js 1.11.23, the latest release: https://github.com/iamkun/dayjs/issues/3463
// The booking tool and its salons are invented. Day.js is the real package.
const app = require("./app");
module.exports = {
  about: "a booking tool for salons",
  ours: { language: "en", offset: 0, clock: "24h", currency: "GBP", tax: "added on top", rows: 20 },
  customers: {
    "riyadh-salon": { language: "ar", offset: 180, clock: "12h", currency: "SAR", tax: "included", rows: 8 },
    "cairo-barber": { language: "ar", offset: 120, clock: "24h", currency: "EGP", tax: "included", rows: 20 },
    "nouakchott-hair": { language: "ar", offset: 0, clock: "24h", currency: "MRU", tax: "included", rows: 20 },
    "delhi-studio": { language: "hi", offset: 330, clock: "12h", currency: "INR", tax: "added on top", rows: 8 },
    "lisbon-cuts": { language: "pt", offset: 0, clock: "24h", currency: "EUR", tax: "included", rows: 12 },
  },
  screens: { "Day sheet": app.daySheet, "Next booking": app.nextBooking, "Receipt": app.receipt },
  dependencies: ["dayjs"],
  files: ["app.js"],
  words: { "language=ar": "Arabic", "offset=180": "a time zone three hours ahead", language: "their language", offset: "their time zone", "Day sheet": "The day sheet" },
};
