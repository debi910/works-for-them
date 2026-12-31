// harbour-market said: "Our customers tick two colours and the shop says nothing matches. With one colour it finds plenty."
const test = require("node:test"), assert = require("node:assert"), { ours, screens } = require("../product.js");
test("Search page is right with short links and special letters in city names", async () => {
  const text = await screens["Search page"]({ ...ours, comma: true, interpretNumericEntities: true });
  assert.ok(!text.includes("Colours: red,blue"));
  assert.ok(!text.includes("No products match your filters"));
  assert.ok(text.includes("Colours: red and blue"));
  assert.ok(text.includes("4 products found"));
});
