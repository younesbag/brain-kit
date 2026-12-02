#!/usr/bin/env node
// Brain lint: front-matter, allowed values, broken [[links]], personal data and secrets.
// Usage (from the brain root): node scripts/lint.mjs
// Zero dependencies, Node 18+.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

const SKIP_DIRS = new Set(["raw", "templates", "node_modules", ".obsidian", ".git", ".claude", "hooks", "scripts"]);
const SKIP_FILES = new Set(["log.md", "CLAUDE.md", "AGENTS.md", "README.md"]);
const REQUIRED_KEYS = ["type", "domain", "date", "status", "supersedes", "sources", "tags"];
const TYPES = new Set(["decision", "result", "research", "lesson", "work", "wiki"]);
const STATUSES = new Set(["active", "superseded", "stale"]);

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const PHONE = /\+(?:\d[ -]?){8,}/g;
const SECRETS = [/sk-[A-Za-z0-9_-]{8,}/, /ghp_[A-Za-z0-9]{8,}/, /AKIA[0-9A-Z]{8,}/, /-----BEGIN/];

// Collect markdown files (relative, forward slashes).
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(full);
    } else if (e.name.endsWith(".md") && !SKIP_FILES.has(e.name)) {
      files.push(path.relative(root, full).split(path.sep).join("/"));
    }
  }
})(root);
files.sort();

const problems = [];
const add = (f, msg) => problems.push(`${f}: ${msg}`);

// Parse the leading front-matter block into a key -> value map (flat, one line per key).
function parseFrontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!m) return null;
  const map = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (kv) map[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, "");
  }
  return { map, end: m[0].length };
}

for (const f of files) {
  // Normalize CRLF and strip a BOM so Windows-edited files parse the same.
  const text = fs.readFileSync(path.join(root, f), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");

  // (a) + (b) front-matter
  const fm = parseFrontMatter(text);
  if (!fm) {
    add(f, "front-matter missing");
  } else {
    for (const k of REQUIRED_KEYS) if (!(k in fm.map)) add(f, `front-matter key missing: ${k}`);
    if ("type" in fm.map && !TYPES.has(fm.map.type)) add(f, `invalid type "${fm.map.type}" (allowed: ${[...TYPES].join("|")})`);
    if ("status" in fm.map && !STATUSES.has(fm.map.status)) add(f, `invalid status "${fm.map.status}" (allowed: ${[...STATUSES].join("|")})`);
  }

  // (c) wiki-links; ignore code spans/fences, which hold syntax examples
  const prose = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  for (const m of prose.matchAll(/\[\[([^\]\n]+?)\]\]/g)) {
    let target = m[1].split("|")[0].split("#")[0].trim().replace(/^\/+/, "").replace(/\.md$/, "");
    if (!target) continue;
    if (!fs.existsSync(path.join(root, target + ".md"))) add(f, `broken link [[${m[1]}]]`);
  }

  // (d) personal data and secrets
  for (const m of text.matchAll(EMAIL)) add(f, `email address: ${m[0]}`);
  for (const m of text.matchAll(PHONE)) add(f, `phone-like number: ${m[0].trim()}`);
  for (const re of SECRETS) {
    const m = text.match(re);
    if (m) add(f, `possible secret: ${m[0].slice(0, 6)}...`);
  }
}

for (const p of problems) console.log(p);
console.log(`${files.length} files, ${problems.length} problems`);
process.exitCode = problems.length ? 1 : 0;
