// Two small helpers: build an element, and turn one of our own drawings into a node.
export const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === "class") n.className = v; else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (v === true) n.setAttribute(k, ""); else if (v !== false && v != null) n.setAttribute(k, v); n.append(...kids.flat().filter(x => x != null)); return n; };
export const pic = svg => { const t = document.createElement("template"); t.innerHTML = svg; return t.content.firstChild; };
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const seen = (node, run, threshold = .35) => { const eye = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { eye.disconnect(); run(); } }, { threshold }); eye.observe(node); };
