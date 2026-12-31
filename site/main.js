// The front page. Mostly pictures: the details are on inside.html.
import cases from "./gen/cases.json";
import stage from "./stage.js";
import doubt from "./doubt.js";
import guard from "./guard.js";
import own from "./own.js";
import { el, pic, seen } from "./dom.js";
import { city, engineer, person, tool } from "./art.js";
const $ = s => document.querySelector(s), REPO = "https://github.com/debi910/works-for-them", link = (href, ...kids) => el("a", { href, target: "_blank", rel: "noopener" }, ...kids);
if (location.hash === "#own" || cases.some(c => "#" + c.id === location.hash)) location.replace("inside.html" + location.hash);
stage($("#stage")); doubt($("#doubt .wrap")); guard($("#guard .wrap"));

// the third ticket, which GitHub started by itself: https://github.com/debi910/works-for-them/actions/runs/52886212118
const trip = el("ol", { class: "trip" }, [["ticket", "Ticket", REPO + "/issues/6"], ["lens", "Cause", REPO + "/actions/runs/52886212118"], ["wrench", "Fix", REPO + "/pull/7/files"], ["merge", "Pull request", REPO + "/pull/7"], ["mail", "Reply", REPO + "/issues/6"]].map(([t, s, href], i) => el("li", { style: `--i:${i}` }, link(href, el("i", {}, pic(tool(t))), s))));
const dial = pic(`<svg viewBox="0 0 200 200" class="dial" role="img" aria-label="27 seconds"><circle cx="100" cy="100" r="88" fill="none" stroke="#e3e7ff" stroke-width="18"/><circle class="run_" cx="100" cy="100" r="88" fill="none" stroke="#1d3bff" stroke-width="18" stroke-linecap="round" pathLength="60" stroke-dasharray="27 60" transform="rotate(-90 100 100)"/><text x="100" y="112" text-anchor="middle" font-size="76" font-weight="720" letter-spacing="-4" fill="#0c0f1a">27</text><text x="100" y="142" text-anchor="middle" font-size="20" fill="#5a6072">seconds</text></svg>`);
$("#proof").replaceChildren(el("h2", {}, "It really did this on GitHub"), el("div", { class: "real_" }, el("div", {}, dial, trip), link(REPO + "/pull/7", el("figure", { class: "shot" }, el("img", { src: "pr.webp", width: 1270, height: 655, loading: "lazy", alt: "The pull request the engineer opened, with its checks: the wrong text is gone, a new test, 137 of 140 screens the same" })))));
seen($("#proof .real_"), () => $("#proof").classList.add("seen"));

// eight tickets to send, and a form for anyone's own words. Both open GitHub's own ticket form, already filled in
const send = (who, said) => `${REPO}/issues/new?template=it-doesnt-work-for-us.yml&customer=${who}&complaint=${encodeURIComponent(said)}`;
const TRY = [["mumbai_motors", 0, "Nobody can sign in.", "Nobody here can sign in. It says to ask our administrator, but that's me, and I can't get in either."], ["munich_tools", 1, "It won't take my Excel file.", "We saved our customer list from Excel and your app won't import it."], ["seoul_games", 2, "Our orders never arrive.", "New orders from our shop never arrive in your app."], ["nairobi_farms", 3, "1,900 contacts are missing.", "We have 2,400 contacts, but your app only has 500 of them and says it's up to date."], ["oslo_energy", 1, "The invite link refuses us.", "I invited our office address, and the link says the invitation isn't for us."], ["kuwait_physio", 0, "Only 8 was taken, not 80!", "The patient paid 80 dinars but only 8 was taken from the card."], ["istanbul_derma", 2, "My calendar hides a branch.", "On my phone the week calendar only shows one of our branches."], ["new_york_family", 3, "Most of my clients are gone!", "I downloaded our client list and most of the people are missing."]];
$("#try .wrap").replaceChildren(el("h2", {}, "Everyday problems. Send one."), el("ul", { class: "cards" }, TRY.map(([who, i, short, said]) => el("li", {}, link(send(who, said), el("div", { class: "view" }, pic(city(who)), pic(person(i, "sad"))), el("p", {}, short), el("span", {}, "Send"))))), own(send), el("p", { class: "fine" }, "It answers on GitHub, usually within a few minutes. You need a GitHub account, but no key."));

const R = cases.filter(c => c.real), order = { right: 0, wrong: 1, none: 2 }, count = (k, v) => R.filter(c => c[k] === v).length, mark = { right: "M5 12.5l4.5 4.5L19 7.5", wrong: "M7 7l10 10M17 7L7 17" };
const rows = [["result", "With experiments", engineer("happy")], ["plain", "Same AI, just guessing", engineer("oops")]].map(([k, t, art]) => el("div", {}, pic(art), el("div", {}, el("h3", {}, t, el("b", {}, `${count(k, "wrong")} wrong`)), el("p", { role: "img", "aria-label": `${count(k, "right")} right, ${count(k, "wrong")} wrong, ${count(k, "none")} without an answer` }, [...R].sort((a, b) => order[a[k]] - order[b[k]]).map((c, i) => el("i", { class: c[k], style: `--i:${i}` }, mark[c[k]] ? pic(`<svg viewBox="0 0 24 24" class="ico"><path d="${mark[c[k]]}"/></svg>`) : null))))));
const dots = el("div", { class: "dots", style: `--n:${R.length}` }, rows); $("#results").replaceChildren(el("h2", {}, "15 real bugs. Far fewer wrong answers."), dots, el("div", { class: "key_" }, el("span", {}, el("i", { style: "background:#00a862" }), "Found the cause"), el("span", {}, el("i", { style: "background:var(--red)" }), "Wrong"), el("span", {}, el("i"), "Said it didn't know"), el("span", {}, "One run each. A small sample."))); seen(dots, () => dots.classList.add("seen"));

const DOORS = [["lab", "lens", "Run the experiments", "#dfe4ff"], ["yours", "wrench", "Use it on your app", "#ffe9d6"], ["tools", "merge", "Connect Claude and your tools", "#ece6ff"], ["real", "shield", "What's real, and its limits", "#d8f5ec"]];
$("#more").replaceChildren(el("h2", {}, "Look inside"), el("ul", { class: "doors" }, DOORS.map(([id, t, s, c]) => el("li", {}, el("a", { href: "inside.html#" + id, style: `--c:${c}` }, pic(tool(t)), el("b", {}, s))))));
