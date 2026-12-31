// Real bug: csv-stringify 6.8.3, fixed in 6.9.0. https://github.com/adaltas/node-csv/issues/510
const rows = [{ date: "2026-12-01", what: "Payment", amount: 120 }, { date: "2026-12-03", what: "Refund", amount: -45.5 }, { date: "2026-12-04", what: "Payment", amount: 80 }];
const screens = ({ stringify }) => ({ "Exported file": s => stringify(rows, { ...s, columns: ["date", "what", "amount"] }) });
module.exports = {
  about: "an accounts app that exports to spreadsheets",
  complaint: "The totals in our spreadsheet are too high. Money we gave back isn't being taken off.",
  ours: { delimiter: ",", header: false, escape_formulas: false, quoted_string: false, bom: false, record_delimiter: "\n" },
  theirs: { delimiter: ";", header: true, escape_formulas: true, quoted_string: true, bom: true, record_delimiter: "\r\n" },
  screens: screens(require("st683/sync")), fixed: screens(require("st690/sync")),
};
