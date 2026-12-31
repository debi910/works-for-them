// One place that talks to the free models: Gemini first, then Groq if there's a key for it. A busy model goes to the back of the queue; every failure is recorded.
const fs = require("fs"), GROQ = process.env.GROQ_API_KEY, GEMINI = process.env.GEMINI_API_KEY || process.env.GEMINI_KEY_FILE || !GROQ;
const MODELS = (process.env.MODELS || [GEMINI && "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash,gemini-3.7-flash,gemini-3.6-flash,gemini-3.5-flash,gemma-4-31b-it,gemma-4-26b-a4b-it", GROQ && "groq:openai/gpt-oss-120b,groq:qwen/qwen3.8-27b,groq:openai/gpt-oss-20b"].filter(Boolean).join(",")).split(",");   // each has its own free daily limit; a used-up one is skipped
const KEY = () => process.env.GEMINI_API_KEY || fs.readFileSync(process.env.GEMINI_KEY_FILE || "/root/.secrets/gemini", "utf8").trim();   // never stored in this repo
const spent = new Set(), fails = new Map();   // models whose free daily quota is used up, and how often each one has failed
const sleep = ms => new Promise(r => setTimeout(r, ms)), post = async (url, headers, body) => { const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, signal: AbortSignal.timeout(50000), body: JSON.stringify(body) }), r = await res.json().catch(() => ({})); return { res, r, text: (r.error && r.error.message) || "" }; };
async function gemini(model, system, user, schema, temperature) {
  const { res, r, text } = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { "x-goog-api-key": KEY() }, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { temperature, responseMimeType: "application/json", responseJsonSchema: schema } });
  if (!res.ok) return { status: res.status, text, day: /PerDay/.test(JSON.stringify(r.error || "")) };
  return { out: r.candidates[0].content.parts.filter(p => p.text && !p.thought).map(p => p.text).join(""), tokens: r.usageMetadata && r.usageMetadata.totalTokenCount }; }
// Groq's strict mode wants additionalProperties: false on every object, and doesn't document maxItems, so we check list lengths ourselves
const strict = s => s.type === "object" ? { ...s, properties: Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, strict(v)])), additionalProperties: false } : s.type === "array" ? { type: "array", items: strict(s.items), ...(s.maxItems ? { description: `at most ${s.maxItems}` } : {}) } : s;
const tooLong = (s, v) => s.type === "object" ? Object.entries(s.properties).some(([k, x]) => tooLong(x, v[k])) : s.type === "array" && ((s.maxItems && v.length > s.maxItems) || v.some(x => tooLong(s.items, x)));
async function groq(model, system, user, schema, temperature) {
  const { res, r, text } = await post("https://api.groq.com/openai/v1/chat/completions", { Authorization: `Bearer ${GROQ}` }, { model, temperature, max_completion_tokens: 2048, ...(/gpt-oss/.test(model) ? { reasoning_effort: "low" } : {}), messages: [{ role: "system", content: system }, { role: "user", content: user }], response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema: strict(schema) } } });
  if (!res.ok) return { status: res.status, text, day: /per day/i.test(text) };
  const out = r.choices[0].message.content; if (tooLong(schema, JSON.parse(out))) throw Error("a list in the answer was too long"); return { out, tokens: r.usage && r.usage.total_tokens }; }
const rank = m => /120b/.test(m) ? 0 : /flash$/.test(m) ? 1 : 2, STRONG = [...MODELS].sort((a, b) => rank(a) - rank(b));   // writing code needs a bigger model. These have small free limits, so nothing else uses them first
async function ask(system, user, schema, log, temperature = 0, strong = false) { // the model that has failed least goes first, in the order above
  const skip = new Set();   // models this question is too long for
  for (let i = 0; i < 10; i++) { const left = (strong ? STRONG : MODELS).filter(m => !spent.has(m) && !skip.has(m)), n = m => fails.get(m) || 0; if (!left.length) break; const model = left.reduce((a, b) => n(b) < n(a) ? b : a), far = model.startsWith("groq:"); let status = 0; try {
    const x = await (far ? groq(model.slice(5), system, user, schema, temperature) : gemini(model, system, user, schema, temperature)); status = x.status || 200;
    if (x.day) { spent.add(model); log.push({ model, error: "daily limit reached" }); i--; continue; } if (status === 413) { skip.add(model); log.push({ model, error: "question too long for its free limit" }); i--; continue; } if (x.out === undefined) throw Error(status + " " + x.text.slice(0, 160));
    const a = JSON.parse(x.out); log.push({ model, user, a, tokens: x.tokens }); return a;
  } catch (e) { fails.set(model, n(model) + 1); log.push({ model, error: String(e).replace(/org_\w+/g, "org").slice(0, 220) }); const fresh = left.some(m => m !== model && n(m) < n(model)); await sleep(fresh ? 500 : status === 429 ? 15000 : status === 503 ? Math.min(20000, 1500 * 1.6 ** i) : 1500); } }
  return null;
}
const str = { type: "string" }, arr = (items, n) => ({ type: "array", items, maxItems: n });
const obj = p => ({ type: "object", properties: p, required: Object.keys(p) });
const another = model => fails.set(model, (fails.get(model) || 0) + 1);   // next time, start with a different model
module.exports = { ask, str, arr, obj, another };
