# السكربتات والخطّاف

كلها تحتاج Node 18 أو أحدث، بلا أي تثبيت حزم. شغّل السكربتات من **جذر الدماغ** (مجلد `my-brain`).

## `scripts/lint.mjs` — فحص الدماغ

يفحص كل ملفات `.md` (عدا `raw/` و`templates/` وملفات `log.md` و`CLAUDE.md` و`AGENTS.md` و`README.md`):

- وجود الترويسة (front-matter) بمفاتيحها السبعة: `type, domain, date, status, supersedes, sources, tags`.
- قيمة `type` من: `decision | result | research | lesson | work | wiki`، وقيمة `status` من: `active | superseded | stale`.
- أن كل رابط `[[...]]` يقود إلى ملف موجود.
- عدم وجود إيميلات أو أرقام هواتف (تبدأ بـ `+`) أو أسرار ظاهرة (`sk-` و`ghp_` و`AKIA` و`-----BEGIN`).

```
node scripts/lint.mjs
```

يطبع كل مشكلة بصيغة `المسار: الرسالة`، وينتهي بـ `N files, M problems`. رمز الخروج 1 إذا وُجدت مشاكل.

## `scripts/refresh-index.mjs` — تحديث الفهرس

يعيد بناء قائمتي «أحدث القرارات» و«أحدث النتائج» داخل `wiki/index.md` بين العلامتين `auto:decisions` و`auto:results`، من أحدث 10 ملفات بحالة `active` في `decisions/` و`results/` (حسب `date` ثم اسم الملف).

```
node scripts/refresh-index.mjs
```

إن لم تجد العلامتين يطبع رسالة ويخرج بدون تعديل الملف. لتغيير العدد: `node scripts/refresh-index.mjs 15`.

## `hooks/session-start.js` — خطّاف بدء الجلسة

يقرأ `wiki/index.md` ويحقنه في بداية كل جلسة Claude Code، مع تذكير للوكيل بأن يقرأ الدماغ قبل القرارات ويسجّل فيه بعد النتائج. يقصّ الفهرس عند 6000 حرف. يصمت تماماً إن فشل أي شيء.

للتسجيل: افتح `hooks/settings-snippet.json`، استبدل `<FULL_PATH_TO_my-brain>` بالمسار الكامل لمجلد my-brain نفسه (ينتهي باسم المجلد، وبشرطات مائلة `/`)، وادمج الكتلة في `~/.claude/settings.json` كما يشرح `README.md` في جذر الحزمة.

لتجربته يدوياً:

```
node hooks/session-start.js
```

لو نقلت الخطّاف خارج مجلد الدماغ، حدّد المكان بمتغير البيئة `BRAIN_DIR`.
