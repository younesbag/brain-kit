#!/usr/bin/env node
// Rebuild the "latest active decisions / results" lists in wiki/index.md
// between the auto markers. Usage (from the brain root): node scripts/refresh-index.mjs [count=10]
// Zero dependencies, Node 18+.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const N = Number(process.argv[2] || 10);
const indexFile = path.join(root, "wiki", "index.md");

function latest(dir) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .map((f) => {
      const t = fs.readFileSync(path.join(abs, f), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
      const fm = (t.match(/^---\n([\s\S]*?)\n---/) || [])[1] || "";
      const get = (k) => ((fm.match(new RegExp(`^${k}:\\s*(.*)$`, "m")) || [])[1] || "").trim().replace(/^["']|["']$/g, "");
      const body = fm ? t.slice(t.indexOf("\n---", 3) + 4) : t;
      const title = ((body.match(/^# (.+)$/m) || [])[1] || f.replace(/\.md$/, "")).trim();
      return { slug: f.replace(/\.md$/, ""), date: get("date"), status: get("status"), title };
    })
    .filter((x) => x.status === "active")
    .sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug))
    .slice(0, N)
    .map((x) => `- ${x.date} · [[${dir}/${x.slug}]] — ${x.title}`);
}

if (!fs.existsSync(indexFile)) {
  console.error("wiki/index.md غير موجود — شغّل الأمر من جذر الدماغ (wiki/index.md not found; run from the brain root)");
  process.exit(1);
}

const raw = fs.readFileSync(indexFile, "utf8");
const crlf = raw.includes("\r\n");
let text = raw.replace(/\r\n/g, "\n");

const sections = [
  { name: "decisions", lines: latest("decisions") },
  { name: "results", lines: latest("results") },
];

// Verify every marker pair exists before touching the file.
for (const s of sections) {
  const start = `<!-- auto:${s.name}:start -->`;
  const end = `<!-- auto:${s.name}:end -->`;
  const i = text.indexOf(start);
  const j = text.indexOf(end);
  if (i === -1 || j === -1 || j < i) {
    console.error(`العلامات ناقصة في wiki/index.md: ${start} ... ${end} (markers missing; file unchanged)`);
    process.exit(1);
  }
}

for (const s of sections) {
  const start = `<!-- auto:${s.name}:start -->`;
  const end = `<!-- auto:${s.name}:end -->`;
  const i = text.indexOf(start) + start.length;
  const j = text.indexOf(end);
  text = text.slice(0, i) + "\n" + (s.lines.length ? s.lines.join("\n") + "\n" : "") + text.slice(j);
}

fs.writeFileSync(indexFile, crlf ? text.replace(/\n/g, "\r\n") : text);
console.log(`refreshed wiki/index.md (${text.split("\n").length} lines)`);
