// The few GitHub calls the engineer makes. Uses GITHUB_TOKEN (as in GitHub Actions), or the signed-in `gh` command.
const { execFileSync } = require("child_process");
function repo(dir) {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  const url = execFileSync("git", ["remote", "get-url", "origin"], { cwd: dir }).toString().trim(), m = url.match(/([\w.-]+\/[\w.-]+?)(\.git)?$/);
  if (!m) throw Error("This repository has no GitHub remote.");
  return m[1];
}
async function api(method, path, body) {
  if (!process.env.GITHUB_TOKEN) {
    const out = execFileSync("gh", ["api", "-X", method, path, ...(body ? ["--input", "-"] : [])], { input: body ? JSON.stringify(body) : undefined, stdio: ["pipe", "pipe", "pipe"] }).toString();
    return out ? JSON.parse(out) : null;
  }
  const res = await fetch("https://api.github.com/" + path, { method, body: body && JSON.stringify(body), headers: { authorization: "Bearer " + process.env.GITHUB_TOKEN, accept: "application/vnd.github+json" } });
  if (!res.ok) throw Error(`GitHub said ${res.status} to ${method} ${path}: ${(await res.text()).slice(0, 200)}`);
  return res.status === 204 ? null : res.json();
}
module.exports = {
  repo,
  issue: (r, n) => api("GET", `repos/${r}/issues/${n}`),
  comment: (r, n, body) => api("POST", `repos/${r}/issues/${n}/comments`, { body }),
  label: (r, n, labels) => api("POST", `repos/${r}/issues/${n}/labels`, { labels }),
  pull: async (r, pr) => {   // a second run on the same ticket updates its pull request
    const [open] = await api("GET", `repos/${r}/pulls?state=open&head=${r.split("/")[0]}:${encodeURIComponent(pr.head)}`);
    return open ? api("PATCH", `repos/${r}/pulls/${open.number}`, { title: pr.title, body: pr.body }) : api("POST", `repos/${r}/pulls`, pr);
  },
};
