// Real bug: qs 6.16.0, fixed in 6.17.0. https://github.com/ljharb/qs/pull/630
const show = v => v === undefined ? "none" : [].concat(v).join(" | ");
const screens = qs => ({
  "Search page": s => {   // the shop builds the link in its own style, then reads it back
    const dot = s.allowDots ? "price.max=50" : "price[max]=50", tags = s.comma ? "tags=red,blue" : "tags[0]=red&tags[1]=blue";
    const q = qs.parse(`${tags}&${dot}&sort=price&sort=new&city=Leeds&gift`, { charset: "iso-8859-1", ...s });
    return `Colours ticked: ${show(q.tags)}\nBoxes ticked: ${[].concat(q.tags || []).length}\nHighest price: ${show(q.price && q.price.max)}\nSorted by: ${show(q.sort)}\nCity: ${show(q.city)}\nGift: ${q.gift === null ? "yes" : show(q.gift)}`; },
  "Shared link": s => qs.stringify({ tags: ["red", "blue"], price: { max: 50 }, gift: null }, { charset: "iso-8859-1", encode: false, allowDots: s.allowDots, strictNullHandling: s.strictNullHandling, arrayFormat: s.comma ? "comma" : "indices" }),
});
module.exports = {
  about: "an online shop",
  complaint: "I tick two colours and the shop tells me nothing matches. With one colour it finds plenty.",
  ours: { comma: false, interpretNumericEntities: false, allowDots: false, strictNullHandling: false, duplicates: "combine", parameterLimit: 1000, depth: 5 },
  theirs: { comma: true, interpretNumericEntities: true, allowDots: true, strictNullHandling: true, duplicates: "last", parameterLimit: 200, depth: 2 },
  screens: screens(require("qs6160")), fixed: screens(require("qs6170")),
};
