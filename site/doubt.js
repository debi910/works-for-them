// The AI's first answer being tested and thrown out. Its two answers are from the recorded run; the lists are made in the visitor's browser.
import app from "./gen/doubt_app.js";
import D from "./gen/doubt.json";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, SAY = { locale: ["The language", "Portuguese"], nameStyle: ["Names with accents", "accented names"] };
export default function doubt(box, el) {
  const names = ks => app.run(D.screen, Object.fromEntries(ks.map(k => [k, D.env[k]]))).split("\n").slice(4, 9), sorted = l => [...l].sort((a, b) => a.localeCompare(b, "pt-BR")).join() === l.join(), all = Object.keys(D.env); let turn = 0;
  const list = (title, ks) => { const l = names(ks), ok = sorted(l); return el("figure", { class: ok ? "fine" : "off" }, el("figcaption", {}, title), el("ol", {}, l.map(n => el("li", {}, n))), el("b", {}, ok ? "In order" : "Out of order")); };
  const rounds = D.blamed.map((k, i) => { const [what, value] = SAY[k], right = i === D.blamed.length - 1; return el("li", { class: "round " + (right ? "holds" : "falls") },
    el("p", { class: "blame" }, el("small", {}, i ? "The AI's second answer" : "The AI's first answer"), el("b", {}, what)), el("div", { class: "pair" }, list(`Your setup, plus ${value}`, [k]), list(`Their setup, minus ${value}`, all.filter(x => x !== k))),
    el("p", { class: "stamp" }, el("b", {}, right ? "Proven" : "Ruled out"), right ? " The mistake comes and goes with this one setting." : " The mistake stays when it's gone, and doesn't come when it's there.")); });
  const again = el("button", { class: "linkish", type: "button", onclick: () => play() }, "Play it again"), row = el("ol", { class: "rounds" }, rounds);
  const P = D.score; box.replaceChildren(el("h2", {}, "The AI got it wrong. The experiment caught it."), el("p", { class: "lead" }, `A clinic in São Paulo said: “${D.complaint}” The AI only gets to suggest a cause. Then we switch it on and off to see.`), row,
    el("p", { class: "tally" }, "On 15 real public bugs, the same AI was wrong ", el("b", {}, `${P.alone} times on its own`), " and ", el("b", {}, P.with === 1 ? "once with experiments" : `${P.with} times with experiments`), `. ${["", "Once", "Twice", "Three times"][P.none]} it said it couldn't find the cause.`), el("p", { class: "note" }, `The AI's answers were recorded on 30 December 2026. The lists are running in your browser now, on an invented clinic. `, again));
  const beats = rounds.flatMap(r => [[r, "s1"], [r, "s2"], [r, "s3"], [r, "s4"]]);
  async function play() { const mine = ++turn; for (const r of rounds) r.classList.remove("s1", "s2", "s3", "s4"); for (const [r, c] of beats) { if (!calm) await new Promise(f => setTimeout(f, c === "s1" ? 700 : c === "s4" ? 1100 : 1300)); if (mine !== turn) return; r.classList.add(c); } }
  if (calm) play(); else { const eye = new IntersectionObserver(e => { if (e[0].isIntersecting) { eye.disconnect(); play(); } }, { threshold: .35 }); eye.observe(row); }
}
