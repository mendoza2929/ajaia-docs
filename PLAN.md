# Ajaia Docs — Delivery Plan (4–6h timebox)

## Product slice (what ships)
A lightweight collaborative document editor: seeded-account login, document
dashboard (owned vs shared), rich-text editor with autosave, txt/md/docx
upload → editable document, owner-managed sharing (viewer/editor roles,
enforced on the server), and Markdown export.

## Prioritized scope
| Priority | Item | Why |
|---|---|---|
| P0 | Auth (seeded users), CRUD docs, persistence across refresh | Core loop must work end-to-end first |
| P0 | TipTap editor: bold/italic/underline, H1–H3, lists, undo/redo, autosave + status | The product *is* the editor |
| P0 | Sharing: owner, grant/change/revoke, owned-vs-shared distinction, viewer read-only enforced server-side | Explicit assignment requirement; must be real logic, not UI theatre |
| P0 | Upload .txt/.md/.docx → new editable doc (type limit stated in UI) | Explicit requirement; txt/md are deterministic, docx via mammoth |
| P1 | Rename, delete, search/filter, save indicator, toasts, validation/errors | Usability/polish cheaply |
| P1 stretch | Export to Markdown (server-side, unit-tested) | Cheap, genuine, testable |
| P2 dropped | Real-time co-editing (CRDT), comments, suggestions | Highest cost/risk; would eat the whole timebox |
| P2 dropped | Version history, enterprise SSO, perfect .docx fidelity, offline | Documented as "next 2–4h" |

## Stack decisions
- **Single repo, one `npm install` at root.** React+Vite+TS client, Express API.
- **Persistence: JSON file store** (`data/db.json`, atomic tmp+rename writes,
  serialized writes). No native deps → `npm install` never fails on a reviewer
  machine; documented as the deliberate tradeoff vs SQLite/Postgres.
- **Auth:** scrypt-hashed seeded passwords, opaque session tokens (hashed at
  rest) in the DB. No OAuth — seeded accounts keep sharing demonstrable.
- **Prod serving:** Express serves the built client from `dist/` on one port
  → one Dockerfile / one deploy target (Render/Railway/Fly). Dev: Vite proxy.
- **Tests:** `node:test` integration tests booting the real app on an
  ephemeral port (auth, CRUD, sharing permissions, upload, export).

## Build order
1. Server: store, security (hash/sanitize), markdown/txt/docx conversion, API.
2. Client: login → dashboard → editor → share dialog → upload.
3. Tests green, production build green, Dockerfile.
4. Docs: README, ARCHITECTURE, AI_WORKFLOW, SUBMISSION.
5. Role-play reviewer: fresh install, `npm run dev`, exercise every flow.

## Risks / mitigations
- TipTap v3 API differences → pin versions, verify with production build.
- Upload parsing edge cases → hard limits (10MB, ext allowlist), clear errors.
- JSON store concurrency → single-process serialized writes; stated limit.
