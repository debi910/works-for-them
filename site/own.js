// "Write your own": pick any customer, look at what they see next to what you see, and say what's wrong in your own words.
import { el, pic, seen } from "./dom.js";
import { city, person } from "./art.js";
const KIND = { office: "Sales app", clinic: "Clinic", shop: "Online shop" }, pretty = n => n.split(/[_-]/).map(x => x[0].toUpperCase() + x.slice(1)).join(" ");
export default function own(send) {
  const who = el("select", { id: "own_who" }), what = el("select", { id: "own_what" }), said = el("textarea", { id: "own_said", rows: 3, maxlength: 600, placeholder: "Say what looks wrong, the way you'd tell a colleague" }), go = el("a", { class: "send_", target: "_blank", rel: "noopener" }, "Send my ticket"), note = el("p", { role: "status" }), face = el("div", { class: "face_" }), mine = el("pre", { dir: "auto" }), theirs = el("pre", { dir: "auto" }), name = el("h4", {});
  const box = el("form", { class: "own_", onsubmit: e => e.preventDefault() }, el("div", {}, el("h3", {}, "Or write your own"), el("div", { class: "two" }, el("label", { for: "own_who" }, "Who are you?", who), el("label", { for: "own_what" }, "Which screen?", what)), el("label", { for: "own_said" }, "What went wrong?", said), go, note), face, el("div", { class: "see" }, el("div", {}, name, theirs), el("div", {}, el("h4", {}, "On our own setup"), mine)));
  const ready = () => { const n = said.value.trim().split(/\s+/).filter(Boolean).length; go.classList.toggle("off", n < 4); if (n >= 4) go.href = send(who.value, said.value.trim()); else go.removeAttribute("href"); go.setAttribute("aria-disabled", String(n < 4)); if (n >= 4) note.textContent = ""; };
  go.addEventListener("click", e => { if (!go.hasAttribute("href")) { e.preventDefault(); note.textContent = "Write at least four words first."; said.focus(); } }); go.tabIndex = 0;
  let all, i = 0; const of = () => all.find(k => k.people[who.value]);
  const show = () => { const k = of(), n = who.value; name.textContent = `${pretty(n)} sees`; theirs.textContent = k.people[n][what.value]; mine.textContent = k.ours[what.value]; };
  const pick = () => { const k = of(), n = who.value, differ = w => k.people[n][w] !== k.ours[w]; what.replaceChildren(...Object.keys(k.ours).sort((a, b) => differ(b) - differ(a)).map(w => el("option", { value: w }, k.words[w]))); i = Object.keys(k.people).indexOf(n); face.replaceChildren(pic(city(n)), pic(person(i, "sad"))); show(); ready(); };
  seen(box, async () => { all = (await import("./gen/people.json")).default; who.replaceChildren(...all.map(k => el("optgroup", { label: KIND[k.kind] }, Object.keys(k.people).map(n => el("option", { value: n }, pretty(n)))))); who.onchange = pick; what.onchange = show; said.oninput = ready; pick(); }, 0);
  ready(); return box;
}
