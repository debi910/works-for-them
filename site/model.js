// Browser stand-in for engine/model.js: replays the recorded answers, or calls Gemini with the visitor's own key. The key stays in this tab's memory.
const str = { type: "string" }, arr = (items, n) => ({ type: "array", items, maxItems: n }), obj = p => ({ type: "object", properties: p, required: Object.keys(p) });
const hash = t => { let h = 2166136261; for (const c of t.normalize("NFKC").replace(/\s+/g, " ")) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
let impl = async () => null;
const replay = answers => { const q = [...answers]; return async (system, user, schema, log) => { const x = q.shift(); if (!x) return null; log.push({ model: x.model, user, a: x.a, same: x.h === hash(user) }); return x.a; }; };
const live = (key, say) => async (system, user, schema, log) => { const models = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];
  for (let i = 0; i < 5; i++) { const model = models[i % 2]; let wait = 1500; try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { temperature: 0, responseMimeType: "application/json", responseJsonSchema: schema } }) });
    const r = await res.json(); if (res.status === 400 || res.status === 401 || res.status === 403) throw Object.assign(Error("Google refused this key: " + (r.error && r.error.message || res.status)), { stop: true });
    if (!res.ok) { if (res.status === 429) wait = 12000; throw Error(`the free model is busy (${res.status})`); }
    const a = JSON.parse(r.candidates[0].content.parts.filter(p => p.text && !p.thought).map(p => p.text).join("")); log.push({ model, user, a, live: true }); return a;
  } catch (e) { if (e.stop) throw e; say(`${e.message}. Trying again.`); await new Promise(r => setTimeout(r, wait)); } } throw Error("The free model stayed busy. Please try again in a minute."); };
module.exports = { ask: (...a) => impl(...a), use: f => { impl = f; }, replay, live, hash, str, arr, obj };
