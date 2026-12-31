// kuwait_physio said: "We did a cleaning for 80 and only 8 was taken from the card. The patient has already left, how do I get the rest?"
const test = require("node:test"), assert = require("node:assert"), { ours, screens } = require("../product.js");
test("Taking a payment is right with Kuwaiti dinars and a weak connection", async () => {
  const text = await screens["take_payment"]({ ...ours, currency: "KWD", network: "flaky" });
  assert.ok(!text.includes("Card charged: KWD 8.000"));
  assert.ok(text.includes("Card charged: KWD 80.000"));
});
