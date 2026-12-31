// The release check, running for real in the visitor's browser: old and new code, every customer, every screen. No AI. Each shop is a customer.
import { list, load, now, ours, customers, words } from "./gen/changes.js";
import compare_ from "../engine/compare.js";
import { el, pic, seen } from "./dom.js";
import { city } from "./art.js";
const { compare, OURS } = compare_, pretty = n => n === OURS ? "You" : n.split("_").map(x => x[0].toUpperCase() + x.slice(1)).join(" "), rest = () => new Promise(r => setTimeout(r)), people = [OURS, ...Object.keys(customers)], NAMES = ["Shorter date maths", "Shorter calendar sum", "Simpler name sort", "Simpler number reading", "A truly safe tidy-up"];
export default function guard(box) {
  let turn = 0, apps = {}; const picks = el("div", { class: "changes", role: "group", "aria-label": "Choose a change" }), says = el("p", { class: "says", role: "status" }), detail = el("div", { class: "detail" }), shops = {};
  const street = el("div", { class: "street" }, people.map((n, i) => shops[n] = el("button", { type: "button", class: "shop" + (n === OURS ? " you" : ""), disabled: true, style: `--i:${i}` }, pic(city(n === OURS ? "you" : n)), el("span", {}, pretty(n)))));
  box.replaceChildren(el("h2", {}, "Change one line. See who it breaks."), picks, says, street, detail);
  const show = h => { for (const [n, s] of Object.entries(shops)) s.classList.toggle("sel", n === h.who); const side = (t, ls, c) => el("div", { class: c }, el("small", {}, t), ls.slice(0, 2).map(l => el("p", { dir: "auto" }, l.trim())), ls.length ? null : el("p", {}, "Gone")); detail.replaceChildren(el("b", {}, `${pretty(h.who)}, ${words[h.screen][0].toLowerCase() + words[h.screen].slice(1)}`), side("Before", h.was, "was"), side("After", h.now, "now")); };
  const choose = i => picks.replaceChildren(...list.map((x, n) => el("button", { type: "button", "aria-pressed": String(n === i), title: `${x.was}  →  ${x.now}`, onclick: () => go(n) }, NAMES[n]))); choose(0);
  async function go(i) {
    const me = ++turn; choose(i); detail.replaceChildren(); says.className = "says"; says.textContent = "Running it for every customer…"; for (const s of Object.values(shops)) { s.className = s.className.replace(/ (ok|broken|sel)/g, ""); s.disabled = true; }
    apps.old ||= (await now()).default; const fresh = (await load[i]()).default; if (me !== turn) return; const screens = apps.old.WORKFLOWS;
    let first = true, last = performance.now(); const look = async (ps, only) => { const out = [{}, {}], main = first; first = false; for (const n of Object.keys(ps)) { out[0][n] = {}; out[1][n] = {}; let same = true; for (const w of only || screens) { if (me !== turn) throw 0; const a = out[0][n][w] = apps.old.run(w, ps[n]), b = out[1][n][w] = fresh.run(w, ps[n]); same &&= a === b; if (performance.now() - last > 14) { await rest(); last = performance.now(); } } if (main) shops[n].classList.add(same ? "ok" : "broken"); } return out; };
    let r; const t = performance.now(); try { r = await compare({ ours, customers }, look); } catch (e) { if (e === 0) return; throw e; } if (me !== turn) return;
    for (const n of r.reached) { shops[n].disabled = false; shops[n].onclick = () => show(r.hits.find(h => h.who === n)); }
    says.className = "says " + (r.hits.length ? "bad" : "good"); says.replaceChildren(el("b", {}, r.hits.length ? `Fine for you. ${r.reached.length} ${r.reached.length === 1 ? "customer" : "customers"} would call.` : "Nobody notices. Ship it."), el("span", {}, `${r.runs.toLocaleString("en")} runs, ${((performance.now() - t) / 1000).toFixed(1)} seconds, no AI`));
    if (r.hits.length) show(r.hits.find(h => !/[\u0600-\u06ff]/.test(h.was.join(""))) || r.hits[0]);
  }
  seen(street, () => turn || go(0), .2);
}
