// A line-up of two suspects. The AI's answers are from a recorded run; the lists are made in the visitor's browser.
import app from "./gen/doubt_app.js";
import D from "./gen/doubt.json";
import { el, pic, calm, seen } from "./dom.js";
import { person } from "./art.js";
const face = (mood, x, y) => `<g fill="none" stroke="#0c0f1a" stroke-width="4" stroke-linecap="round"><circle cx="${x - 16}" cy="${y}" r="3.5" fill="#0c0f1a"/><circle cx="${x + 16}" cy="${y}" r="3.5" fill="#0c0f1a"/><path d="M${x - 9} ${y + 15}q9 ${mood ? -9 : 9} 18 0"/></g>`, legs = `<path d="M66 156v26M94 156v26M58 183h12M90 183h12" stroke="#0c0f1a" stroke-width="7" stroke-linecap="round" fill="none"/>`;
const WHO = { locale: ["The language", `<svg viewBox="0 0 160 190" aria-hidden="true">${legs}<circle cx="80" cy="94" r="64" fill="#7fc4ff"/><path d="M80 30c-44 38-44 90 0 128M80 30c44 38 44 90 0 128M22 68h116M22 122h116" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="4"/>${face(1, 80, 90)}</svg>`], nameStyle: ["Names with accents", `<svg viewBox="0 0 160 190" aria-hidden="true">${legs}<rect x="20" y="42" width="120" height="116" rx="22" fill="#ff7d8c"/><path d="M58 26l22-17 22 17" fill="none" stroke="#ff7d8c" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><text x="80" y="78" text-anchor="middle" font-family="Geist,sans-serif" font-size="30" font-weight="800" fill="#fff">Ângela</text>${face(0, 80, 104)}</svg>`] };
export default function doubt(box) {
  const all = Object.keys(D.env), without = k => app.run(D.screen, Object.fromEntries(all.filter(x => x !== k).map(x => [x, D.env[x]]))).split("\n").slice(4, 9); let turn = 0;
  const suspects = D.blamed.map((k, i) => { const list = without(k), ok = [...list].sort((a, b) => a.localeCompare(b, "pt-BR")).join() === list.join(), [name, art] = WHO[k];
    return el("li", { class: "suspect " + (ok ? "guilty" : "free") }, el("div", { class: "stand" }, pic(art), el("b", { class: "stamp" }, ok ? "Proven" : "Ruled out")), el("h3", {}, name), el("div", { class: "blocks", role: "img", "aria-label": `Without it, the list starts with ${list.join(", ")}` }, list.map((n, j) => el("i", { style: `--i:${j}`, title: n }, n[0]))), el("p", {}, ok ? "Take it away: back in order." : "Take it away: still a mess.")); });
  const row = el("ol", { class: "lineup" }, suspects); box.replaceChildren(el("div", { class: "title" }, el("h2", {}, "The AI blamed the wrong one. We checked."), el("div", { class: "hint" }, pic(person(2, "sad")), el("p", {}, "“The client list isn't in alphabetical order.”"))), row, el("button", { class: "linkish", type: "button", onclick: () => play() }, "Play again"));
  async function play() { const mine = ++turn; for (const s of suspects) s.classList.remove("s1", "s2", "s3"); for (const s of suspects) for (const c of ["s1", "s2", "s3"]) { if (!calm) await new Promise(f => setTimeout(f, c === "s1" ? 600 : 1100)); if (mine !== turn) return; s.classList.add(c); } }
  calm ? play() : seen(row, play);
}
