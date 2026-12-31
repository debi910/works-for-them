// A small booking tool for salons, built on Day.js. The offset is the salon's time zone in minutes.
const dayjs = require("dayjs"); dayjs.extend(require("dayjs/plugin/utc")); dayjs.extend(require("dayjs/plugin/preParsePostFormat")); for (const l of ["ar", "pt", "hi"]) require("dayjs/locale/" + l); dayjs.locale("en");
const NOW = "2026-12-31T08:30:00Z", BOOKED = [["Haircut", "2026-12-30T10:00:00Z", 30], ["Colour", "2026-12-31T06:15:00Z", 90], ["Haircut", "2026-12-31T09:00:00Z", 30], ["Beard trim", "2026-12-31T13:30:00Z", 15], ["Colour", "2027-01-02T11:00:00Z", 90]];
const local = (t, s) => dayjs.utc(t).utcOffset(s.offset).locale(s.language), clock = s => s.clock === "12h" ? "h:mm A" : "HH:mm", money = (n, s) => `${n.toFixed(2)} ${s.currency}`;
function daySheet(s) { // everything booked between midnight and midnight, salon time
  const from = local(NOW, s).startOf("day"), to = from.add(1, "day"), mine = BOOKED.filter(([, t]) => { const x = local(t, s); return x.valueOf() >= from.valueOf() && x.valueOf() < to.valueOf(); });
  return [`Day sheet for ${local(NOW, s).format("D MMMM YYYY")}`, ...mine.slice(0, s.rows).map(([what, t, min]) => `${local(t, s).format(clock(s))}  ${what}, ${min} minutes`), mine.length ? `${mine.length} bookings today` : "No bookings today"].join("\n"); }
const nextBooking = s => { const [what, t, min] = BOOKED.find(([, t]) => local(t, s).valueOf() > local(NOW, s).valueOf()); return [`Next: ${what}`, `Starts ${local(t, s).format("D MMMM, " + clock(s))}`, `Ends ${local(t, s).add(min, "minute").format(clock(s))}`].join("\n"); };
const receipt = s => { const price = 40, tax = s.tax === "included" ? 0 : price * 0.2; return ["Receipt", `Paid ${local("2026-12-30T10:30:00Z", s).format("D MMMM YYYY, " + clock(s))}`, `Haircut: ${money(price, s)}`, `Tax${s.tax === "included" ? " (included)" : ""}: ${money(s.tax === "included" ? price / 6 : tax, s)}`, `Total: ${money(price + tax, s)}`].join("\n"); };
module.exports = { daySheet, nextBooking, receipt };
