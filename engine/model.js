// One place that talks to the free model. Tries again when it is busy, waiting longer each time; every failure is recorded.
const fs = require("fs"), MODELS = (process.env.MODELS || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash,gemini-3.7-flash,gemini-3.6-flash,gemini-3.5-flash,gemma-4-31b-it,gemma-4-26b-a4b-it").split(",");   // each has its own free daily limit; a used-up one is skipped
const KEY = () => process.env.GEMINI_API_KEY || fs.readFileSync(process.env.GEMINI_KEY_FILE || "/root/.secrets/gemini", "utf8").trim();   // never stored in this repo
const spent = new Set();   // models whose free daily quota is used up
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ask(system, user, schema, log, temperature = 0) { // tries each free model in turn; every failure is recorded
  for (let i = 0; i < 10; i++) { const left = MODELS.filter(m => !spent.has(m)); if (!left.length) break; const model = left[i % left.length]; let status = 0; try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": KEY() }, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { temperature, responseMimeType: "application/json", responseJsonSchema: schema } }) });
    status = res.status; const r = await res.json(); if (/PerDay/.test(JSON.stringify(r.error || ""))) { spent.add(model); log.push({ model, error: "daily limit reached" }); i--; continue; } if (!res.ok) throw Error(status + " " + (r.error && r.error.message || "").slice(0, 160));
    const a = JSON.parse(r.candidates[0].content.parts.filter(p => p.text && !p.thought).map(p => p.text).join("")); log.push({ model, user, a, tokens: r.usageMetadata && r.usageMetadata.totalTokenCount }); return a;
  } catch (e) { log.push({ model, error: String(e).slice(0, 220) }); await sleep(status === 429 && !spent.has(model) ? 15000 : status === 503 ? Math.min(20000, 1500 * 1.6 ** i) : 1500); } }
  return null;
}
const str = { type: "string" }, arr = (items, n) => ({ type: "array", items, maxItems: n });
const obj = p => ({ type: "object", properties: p, required: Object.keys(p) });
module.exports = { ask, str, arr, obj };
