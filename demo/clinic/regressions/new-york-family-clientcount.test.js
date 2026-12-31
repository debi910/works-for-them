// new_york_family said: "We downloaded our client list to send letters and four out of five people are missing from the file."
const test = require("node:test"), assert = require("node:assert"), { ours, screens } = require("../product.js");
test("Exporting the client list is right with 5,000 clients", async () => {
  const text = await screens["export_spreadsheet"]({ ...ours, clientCount: 5000 });
  assert.ok(!text.includes("Rows in file: 1000"));
  assert.ok(text.includes("Rows in file: 5000"));
});
