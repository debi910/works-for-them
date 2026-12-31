// Compares two versions of the product for every customer, and names the settings that make them differ. No AI: the same change always gives the same answer.
const OURS = "Your own setup", key = (w, s) => w + "|" + JSON.stringify(s), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lines = (a, b) => { const A = a.split("\n"), B = b.split("\n"); const was = A.filter(l => l.trim() && !B.includes(l)), now = B.filter(l => l.trim() && !A.includes(l)); return was.length || now.length ? { was, now } : { was: A.filter((l, i) => l !== B[i]), now: B.filter((l, i) => l !== A[i]) }; };   // the same lines in another order still count
// look(people, screens) runs the screens (all of them if none are named) for { name: settings } on both versions and gives [before, after]
async function compare({ ours, customers }, look) {
  const people = { [OURS]: ours, ...Object.fromEntries(Object.entries(customers).map(([n, s]) => [n, { ...ours, ...s }])) }, [a, b] = await look(people), screens = Object.keys(a[OURS]), hits = [];
  for (const who of Object.keys(people)) for (const w of screens) if (a[who][w] !== b[who][w]) hits.push({ who, screen: w, before: a[who][w], after: b[who][w], ...lines(a[who][w], b[who][w]), crash: b[who][w].startsWith("Error:") && !a[who][w].startsWith("Error:"), because: null });
  const mine = new Set(hits.filter(h => h.who === OURS).map(h => h.screen)); const count = o => 2 * Object.values(o).reduce((n, x) => n + Object.keys(x).length, 0); let runs = count(a);
  // Which settings bring the difference out? Each of the customer's own settings alone, then in pairs, on top of ours
  const trial = {}, sets = {}; for (const h of hits) if (h.who !== OURS && !mine.has(h.screen) && !sets[h.who]) { const s = people[h.who], ks = Object.keys(s).filter(k => !same(s[k], ours[k]));
    sets[h.who] = [...ks.map(k => [k]), ...ks.flatMap((k, i) => ks.slice(i + 1).map(q => [k, q]))]; for (const x of sets[h.who]) { const pick = Object.fromEntries(x.map(k => [k, s[k]])); trial[key("", pick)] = { ...ours, ...pick }; } }
  if (Object.keys(trial).length) { const [x, y] = await look(trial, [...new Set(hits.map(h => h.screen))]); runs += count(x);
    for (const h of hits) if (sets[h.who] && !mine.has(h.screen)) { const s = people[h.who], found = sets[h.who].find(ks => { const id = key("", Object.fromEntries(ks.map(k => [k, s[k]]))); return x[id][h.screen] !== y[id][h.screen]; }); if (found) h.because = Object.fromEntries(found.map(k => [k, s[k]])); } }
  for (const h of hits) h.hidden = h.who !== OURS && !mine.has(h.screen);   // you wouldn't have seen this one yourself
  return { runs, screens: screens.length, customers: Object.keys(customers).length, mine: [...mine], hits, reached: [...new Set(hits.filter(h => h.who !== OURS).map(h => h.who))] };
}
module.exports = { compare, OURS };
