// Claude Code SessionStart hook: inject the brain's main index (wiki/index.md)
// so every session knows what the knowledge base holds.
// Fails silent: any error means no output and no injection.
const fs = require("fs");
const path = require("path");

const MAX = 6000;

try {
  // BRAIN_DIR env var wins; otherwise the brain root is one level above hooks/.
  const brain = (process.env.BRAIN_DIR || path.resolve(__dirname, "..")).replace(/\\/g, "/");
  let body = fs
    .readFileSync(path.join(brain, "wiki", "index.md"), "utf8")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/^---\n[\s\S]*?\n---\s*/, "");
  if (body.length > MAX) body = body.slice(0, MAX) + "\n…(مقطوع — افتح الملف كاملاً)";

  const context =
    `# الدماغ (قاعدة المعرفة المشتركة) — ${brain}\n` +
    "قبل أي قرار أو بحث أو خطة: اقرأ الفهرس والصفحات المعنية (مهارة brain ← query). " +
    "بعد أي نتيجة أو قرار أو بحث أو درس: سجّله (مهارة brain ← record). " +
    "الأرقام فيه لقطات مؤرخة.\n\n" +
    body;

  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context } })
  );
} catch {
  // brain missing or unreadable: inject nothing
}
