// The shop's search page: it reads the filters back out of the link.
const qs = require("qs6163");
const list = v => v === undefined ? "none" : [].concat(v).join(" and ");
function searchPage(s) {
  const colours = s.comma ? "colour=red,blue" : "colour[0]=red&colour[1]=blue", price = s.allowDots ? "price.max=50" : "price[max]=50";
  const q = qs.parse(`${colours}&${price}&sort=price&sort=new&city=Leeds`, { charset: "iso-8859-1", ...s }), stock = ["red", "blue", "green", "red", "blue"];
  const found = stock.filter(c => [].concat(q.colour).includes(c)).length;
  return `Colours: ${list(q.colour)}\nUp to: £${list(q.price && q.price.max)}\nSorted by: ${list(q.sort)}\nShips to: ${list(q.city)}\n${found ? found + " products found" : "No products match your filters"}`;
}
const shareLink = s => qs.stringify({ colour: ["red", "blue"], price: { max: 50 } }, { encode: false, allowDots: s.allowDots, arrayFormat: s.comma ? "comma" : "indices" });
module.exports = { searchPage, shareLink };
