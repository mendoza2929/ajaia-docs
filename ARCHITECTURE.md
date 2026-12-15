# Architecture Note

## What I prioritized, and why

The brief rewards a coherent vertical slice over breadth, so the build order
was: **(1) persistence + auth, (2) editor with autosave, (3) server-enforced
sharing, (4) upload conversion, (5) polish/export** — each layer only started
once the previous one was testable. The sharing model is enforced in Express
middleware-style route guards, not just hidden buttons, because "visible
distinction between owned and shared" is only convincing if a viewer truly
cannot write (the test suite proves a viewer PUT returns 403 while an editor
PUT succeeds).

## System overview

```
Browser (React + TipTap)
  │  fetch /api/*  (Bearer session token)
  ▼
Express (server/app.js)
  ├── auth        scrypt passwords, opaque session tokens (hashed at rest)
  ├── documents   CRUD with role checks (owner / editor / viewer)
  ├── shares      owner-only grant / role-change / revoke
  ├── uploads     multer → txt/md/docx → sanitized HTML → new document
  └── export      HTML → Markdown
  ▼
JSON store (server/db.js)  data/db.json — serialized, atomic tmp+rename writes
```

In production the same Express process serves the built client from `dist/`,
so deployment is a single artifact on a single port. In dev, Vite proxies
`/api` to the API server.

## Key decisions & tradeoffs

| Decision | Why | Cost accepted |
|---|---|---|
| JSON file store over SQLite/Postgres | Zero native deps → `npm install` cannot fail on a reviewer machine; atomic writes are enough for a single-process demo | No horizontal scaling; needs a volume on ephemeral hosts. Migration path: `db.js` already isolates all persistence behind `createStore()`; only that module would change. |
| TipTap (ProseMirror) over hand-rolled contentEditable | Schema-driven HTML stays consistent; undo/redo, lists, headings are correct out of the box | Bundle ~660 kB (210 kB gzip); chunk-size warning noted, acceptable for an editor |
| Content stored as sanitized HTML | Matches TipTap output; readable in the JSON store; upload conversions (Mammoth/md/txt) all target HTML | Server runs an allowlist sanitizer on every write/import so stored HTML is never trusted blindly |
| Seeded accounts + session tokens over OAuth/sign-up | Sharing is demonstrable in 30 seconds with no email infrastructure | No real identity; `/api/users` exposes the demo directory to logged-in users |
| Line-based Markdown subset parser (import) | Deterministic, dependency-free, easy to reason about | Not CommonMark (no nested lists/tables/images) — boundary stated in the UI/README |
| Last-write-wins autosave over CRDT sync | Fits the timebox; autosave + save-flush-on-exit covers realistic single-editor flows | Simultaneous editors can overwrite each other — the documented next step |

## Security notes (demo-appropriate)

Passwords are scrypt-hashed; session tokens are random 64-hex-char values
stored SHA-256-hashed with a 7-day expiry. Uploaded/edited HTML passes an
allowlist sanitizer (dangerous tags, event handlers, and non-http(s) links
stripped). Every document route re-checks the caller's role server-side.
This is deliberately *not* production hardening (no rate limiting, CSRF
token, or account recovery) — those are listed below, not hidden.

## What is working / incomplete / next

**Working:** login/logout/session restore; create/rename/delete/search;
rich-text editing with autosave and save status; owned vs. shared lists;
share grant/role-change/revoke with server-side enforcement; txt/md/docx
upload → editable doc; Markdown export; persistence across restarts;
integration tests; Docker/Render deployment definitions.

**Incomplete (known):** no real-time collaboration (collaborators overwrite
on save), no comments/suggestions/version history, no sign-up or password
reset, .docx images/tables dropped, Markdown import is a subset, JSON store
is single-process only.

**Next with 2–4 more hours:**
1. Presence + last-writer conflict notice (or Yjs CRDT if real-time is the goal).
2. Document version history from the existing `updatedAt` + a snapshots array.
3. Role-based polish: editor-can-comment, viewer-can-suggest.
4. Migrate `db.js` to SQLite (better-sqlite3) behind the same store interface.
5. Rate limiting on login, CSRF protection, and real account sign-up.
