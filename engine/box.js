// Runs the product in its own process. With BOX set it runs in a locked container instead: no network, no keys, nothing writable.
// Code that an AI wrote, perhaps steered by a stranger's ticket, never runs next to a secret.
const path = require("path"), { execFileSync } = require("child_process");
const clean = () => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/TOKEN|KEY|SECRET|PASSWORD|DATABASE_URL|^NODE_TEST_CONTEXT$/i.test(k)) delete e[k]; return e; };
function node(dir, args, input) {
  const opt = { cwd: dir, input, env: clean(), stdio: ["pipe", "pipe", "pipe"], maxBuffer: 1 << 26, timeout: 120000 }; if (!process.env.BOX) return execFileSync(process.execPath, args, opt).toString();
  const see = [...new Set([dir, __dirname])].flatMap(d => ["-v", `${d}:${d}:ro`]), id = process.getuid ? ["--user", `${process.getuid()}:${process.getgid()}`] : [];
  return execFileSync("docker", ["run", "--rm", "-i", "--network", "none", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--memory", "512m", "--cpus", "2", "--pids-limit", "64", ...id, ...see, "-w", dir, process.env.BOX, "node", ...args], opt).toString();
}
module.exports = { node, clean };
