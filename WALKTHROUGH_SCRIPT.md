# Walkthrough Video — Script & Shot List (3–5 minutes)

Record with Loom (unlisted) or YouTube (unlisted), then paste the link into
`VIDEO_LINK.txt`. narration below is timed for ~4 minutes at a natural pace.

## 0:00–0:25 — Hook & scope
*Shot: login screen.*
"Hi, I'm walking through Ajaia Docs — a collaborative document editor I built
in the timebox. I deliberately scoped it to one coherent slice: create and
edit rich-text documents with autosave, import files as editable documents,
and share them with real viewer/editor roles enforced on the server. What I
did *not* build — real-time co-editing, comments, version history — I'll call
out at the end, along with why."

## 0:25–1:10 — Dashboard & document creation
*Shot: log in as Maya; show Mine vs Shared tabs and seed docs.*
"Three seeded accounts, all password demo1234. Maya owns the Welcome doc and
is a viewer on Daniel's roadmap doc — you can see owned vs shared is a
first-class distinction, not an afterthought. Create a new document…"
*Edit: type, apply bold/heading/list, point at 'Saving… → Saved' indicator,
rename inline, refresh the page to prove persistence.*

## 1:10–1:50 — File upload
*Shot: drag a .md (or .docx) file onto the dropzone.*
"The upload dropzone states exactly what's supported — txt, md, docx, 10 MB.
Dropping a Markdown file converts it into a new editable document I own:
headings, bold, lists all survive. Unsupported types are rejected with a
clear error, and that validation is covered by an automated test."

## 1:50–3:00 — Sharing (the core demo)
*Shot: Share dialog as Maya; grant Daniel viewer; log out/in as Daniel.*
"Sharing is where I spent the depth budget. As Maya I can grant Daniel
viewer or editor access, change roles, and revoke. Now as Daniel, his Shared
tab shows this document — but the editor is read-only, and if he tried to
save anyway the server would reject it with a 403; the UI lock is backed by
server-side role checks. Back as Maya, promote Daniel to editor — now he can
edit, but still can't share or delete, because only owners manage access.
Revoke him, and access disappears immediately. That matrix — owner, editor,
viewer — is asserted by eight integration tests you can run with npm test."

## 3:00–3:35 — Architecture in one breath
*Shot: brief scroll of ARCHITECTURE.md / repo layout.*
"Architecturally: React and TipTap on the front, Express on the back, and a
JSON file store with atomic writes — a deliberate tradeoff. Zero native
dependencies means npm install can't fail on a reviewer machine, and the
store is isolated behind one module so SQLite or Postgres is a drop-in later.
Passwords are scrypt-hashed, session tokens hashed at rest, and every write
passes an HTML allowlist sanitizer. The whole app deploys as one container
on one port; the Dockerfile and Render blueprint are in the repo."

## 3:35–4:10 — AI workflow & honest gaps
*Shot: AI_WORKFLOW.md headings.*
"On AI usage: I used Muse throughout — it drafted the API, converters,
and tests fast, which bought me time for verification: the test suite, a
production-build smoke test, and cutting features it proposed that didn't
fit the timebox, like fake presence indicators. What's incomplete: no
real-time collaboration — saves are last-write-wins — no comments or version
history, and docx images are stripped. With two to four more hours I'd add
version snapshots and move the store to SQLite. Thanks for watching."

## Recording checklist
- [ ] Pre-upload a sample `.md` and `.docx` to your desktop for the dropzone demo
- [ ] Test the viewer read-only moment once before recording (Daniel's Roadmap doc is a shortcut)
- [ ] Keep the terminal out of frame; show `npm test` output only if time allows
- [ ] Paste the unlisted link into `VIDEO_LINK.txt` and add the live URL to `SUBMISSION.md` / README
