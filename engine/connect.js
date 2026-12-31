// Connects the engineer to other apps through MCP (https://modelcontextprotocol.io), which databases, Sentry, Linear, Slack, Stripe and others support.
// Only the product file calls these apps. The AI never does, so text in a ticket can't make it use one.
const { spawn } = require("child_process"), VERSION = "2025-06-18", HELLO = { protocolVersion: VERSION, capabilities: {}, clientInfo: { name: "works-for-them", version: "1.0.0" } };
const secret = (n, app) => { if (!process.env[n]) throw Error(`Set ${n} to connect to ${app}.`); return process.env[n]; };
// a connected program gets only what it needs to start, and never the engineer's own keys
const SAFE = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(PATH|HOME|USERPROFILE|SystemRoot|APPDATA|LOCALAPPDATA|TEMP|TMP|TMPDIR|NODE_EXTRA_CA_CERTS|SSL_CERT_FILE|(https?|no)_proxy|npm_config_(cafile|registry|cache|proxy|https_proxy))$/i.test(k)));
// a program on this computer, spoken to line by line
function program({ command, args = [], env = {} }, app) {
  const p = spawn(command, args, { stdio: ["pipe", "pipe", "ignore"], env: { ...SAFE(), ...Object.fromEntries(Object.entries(env).map(([k, v]) => [k, v.startsWith("$") ? secret(v.slice(1), app) : v])) }, shell: process.platform === "win32" }), waiting = new Map(); let left = "", n = 0;
  const fail = m => { for (const w of waiting.values()) w.reject(Error(m)); waiting.clear(); }; p.on("error", e => fail(`Couldn't start ${app}: ${e.message}`)); p.on("exit", () => fail(`${app} stopped.`)); p.stdin.on("error", () => {});
  p.stdout.on("data", d => { left += d; const ls = left.split("\n"); left = ls.pop(); for (const l of ls) { let m; try { m = JSON.parse(l); } catch { continue; } if (m.id !== undefined && waiting.has(m.id) && !m.method) { waiting.get(m.id).resolve(m); waiting.delete(m.id); } } });
  const write = m => p.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
  return { ask: (method, params) => new Promise((resolve, reject) => { if (p.exitCode !== null) return reject(Error(`${app} stopped.`)); const id = ++n; waiting.set(id, { resolve, reject }); write({ id, method, params }); }), tell: method => write({ method }), close: () => { p.removeAllListeners("exit"); p.stdin.end(); p.kill(); } };
}
// a hosted server, spoken to over HTTPS
function hosted({ url, token }, app) { let session, n = 0; const send = async m => { const res = await fetch(url, { method: "POST", signal: AbortSignal.timeout(60000), headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(n > 1 && { "mcp-protocol-version": VERSION }), ...(session && { "mcp-session-id": session }), ...(token && { authorization: "Bearer " + secret(token, app) }) }, body: JSON.stringify({ jsonrpc: "2.0", ...m }) }); session = res.headers.get("mcp-session-id") || session; const t = await res.text(); if (!res.ok) throw Error(`${app} said ${res.status}: ${t.slice(0, 200)}`); if (m.id === undefined) return;
    const all = (res.headers.get("content-type") || "").includes("event-stream") ? t.split(/\r?\n\r?\n/).map(e => e.split(/\r?\n/).filter(l => l.startsWith("data:")).map(l => l.slice(5)).join("\n")).filter(s => s.trim()).map(s => JSON.parse(s)) : [JSON.parse(t)]; return all.find(x => x.id === m.id) || { error: { message: "no answer" } }; };
  return { ask: (method, params) => send({ id: ++n, method, params }), tell: method => send({ method }), close: () => {} }; }
// { database: { command, args, env } or { url, token } } gives { database: (tool, input) => result }
async function open(apps = {}) { const lines = [], out = { close: async () => lines.forEach(l => l.close()) };
  for (const [app, how] of Object.entries(apps)) { const line = how.url ? hosted(how, app) : program(how, app); lines.push(line);
    const ask = async (method, params, limit = 60) => { let timer; const late = new Promise((_, no) => { timer = setTimeout(() => no(Error(`${app} didn't answer in ${limit} seconds.`)), limit * 1000); }); try { const m = await Promise.race([line.ask(method, params), late]); if (m.error) throw Error(`${app}: ${m.error.message}`); return m.result; } finally { clearTimeout(timer); } };
    try { await ask("initialize", HELLO, 180);   // the first start may download it
      await line.tell("notifications/initialized"); } catch (e) { lines.forEach(l => l.close()); throw e; }
    out[app] = async (tool, input = {}) => { const r = await ask("tools/call", { name: tool, arguments: input }), text = (r.content || []).filter(c => c.type === "text").map(c => c.text).join("\n"); if (r.isError) throw Error(`${app} refused ${tool}: ${text.slice(0, 300)}`); if (r.structuredContent) return r.structuredContent; try { return JSON.parse(text); } catch { return text; } };
    out[app].tools = async () => (await ask("tools/list", {})).tools.map(t => ({ name: t.name, about: t.description })); }
  return out; }
module.exports = { open };
