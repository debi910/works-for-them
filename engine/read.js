// Shared by the script and the agent: read dates, times and amounts off a screen in any language.
const lat = s => s.normalize("NFKC").replace(/[\u200e\u200f\u061c]/g, "").replace(/\s+/g, " ");
const DAY = 864e5, memo = new Map();
const cached = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
function dayTable(env) { return cached("d" + env.locale + env.timezone + env.now, () => {
  const f = new Intl.DateTimeFormat(env.locale, { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const p = {}; for (const x of new Intl.DateTimeFormat("en-US", { timeZone: env.timezone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(env.now))) p[x.type] = +x.value;
  const t = Date.UTC(p.year, p.month - 1, p.day, 12), out = []; for (let i = -400; i <= 400; i++) out.push([lat(f.format(new Date(t + i * DAY))), i]); return out; }); }
function timeTable(env) { return cached("t" + env.locale + env.clock, () => {
  const f = new Intl.DateTimeFormat(env.locale, { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: env.clock === "12h" }), out = [];
  for (let m = 0; m < 1440; m++) out.push([lat(f.format(new Date(m * 6e4))), m]); return out.sort((a, b) => b[0].length - a[0].length); }); }
const ok = f => { try { f(); return true; } catch { return false; } };
const usable = e => cached("e" + [e.locale, e.timezone, e.now, e.clock], () => ({ locale: ok(() => new Intl.NumberFormat(e.locale)) ? e.locale : "en-GB", timezone: ok(() => new Intl.DateTimeFormat("en", { timeZone: e.timezone })) ? e.timezone : "UTC", now: isNaN(new Date(e.now)) ? 0 : e.now, clock: e.clock }));   // another app may name these differently
function read(line, given) { const env = usable(given);
  let s = lat(line); const days = [], times = [], nums = [];
  for (const [t, i] of dayTable(env)) if (s.includes(t) && !/\d/.test(s[s.indexOf(t) - 1] || "")) { days.push([s.indexOf(t), i]); s = s.replace(t, "#".repeat(t.length)); }
  for (const [t, m] of timeTable(env)) { let k; while ((k = s.indexOf(t)) >= 0) { times.push([k, m]); s = s.slice(0, k) + "~".repeat(t.length) + s.slice(k + t.length); } }
  const ps = new Intl.NumberFormat(env.locale, { minimumFractionDigits: 1 }).formatToParts(12345.5), dec = (ps.find(p => p.type === "decimal") || { value: "." }).value;
  for (const m of s.matchAll(/\d[\d.,' ]*\d|\d/g)) nums.push(+[...m[0]].filter(c => /\d/.test(c) || c === dec).join("").replace(dec, "."));
  const ord = a => a.sort((x, y) => x[0] - y[0]).map(x => x[1]); return Object.defineProperty({ days: ord(days), times: ord(times), nums }, "rest", { value: s, enumerable: false });
}
const signature = (screen, env) => JSON.stringify(screen.split("\n").map(l => read(l, env)));
module.exports = { read, signature };
