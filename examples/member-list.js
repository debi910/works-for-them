// Real bug: papaparse 5.5.3, fixed in 5.5.4. https://github.com/mholt/PapaParse/issues/1068
const members = [{ Name: "Khan, Sara", Note: "Prefers mornings" }, { Name: "O'Brien, Aoife", Note: "New" }, { Name: "Lund, Per", Note: "" }];
const screens = csv => ({
  "Downloaded list": s => csv.unparse(members, s),
  "Uploaded again": s => csv.parse(csv.unparse(members, s), { delimiter: s.delimiter, quoteChar: s.quoteChar }).data.map(r => r.join(" / ")).join("\n"),
});
module.exports = {
  about: "a club's membership app",
  complaint: "One of our members keeps getting the name spelled wrong when we download the list and load it back.",
  ours: { delimiter: ",", quoteChar: "\"", quotes: false, header: true, newline: "\n", escapeFormulae: false },
  theirs: { delimiter: ";", quoteChar: "'", quotes: true, header: false, newline: "\r\n", escapeFormulae: true },
  screens: screens(require("pp553")), fixed: screens(require("pp554")),
};
