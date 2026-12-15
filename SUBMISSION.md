# Submission Contents

This folder contains everything needed to evaluate the Ajaia Docs assignment.

| File / path | What it is |
|---|---|
| `README.md` | Setup & run instructions, seeded accounts, deployment, limitations |
| `ARCHITECTURE.md` | Architecture note: priorities, tradeoffs, working/incomplete/next |
| `AI_WORKFLOW.md` | AI tools/workflow note: usage, rejections, verification |
| `PLAN.md` | The delivery plan written before building (scope, build order, risks) |
| `VIDEO_LINK.txt` | Walkthrough video URL (see `WALKTHROUGH_SCRIPT.md` for the script) |
| `WALKTHROUGH_SCRIPT.md` | 3–5 minute narration script + shot list for recording |
| `server/`, `client/`, `scripts/` | Source code (Express API + React/Vite/TS client) |
| `package.json`, `package-lock.json` | Single-install dependency manifest (Node 20+) |
| `Dockerfile`, `render.yaml`, `.dockerignore` | Deployment definitions (single-port app) |
| `data/` | Runtime JSON store directory — **empty in this submission**; seeded automatically on first run |

## Live deployment

- **Live URL:** _to be filled in after deploying (see below)_ — the app deploys
  as one container: `docker build -t ajaia-docs . && docker run -p 8080:8080 ajaia-docs`,
  or via the included `render.yaml` (Render blueprint, free plan).
- **Honest status:** the production build (`npm run build` + `npm start`) was
  verified locally end-to-end over HTTP. Docker is not installed on the build
  machine used here, so the image build itself was not executed — the
  Dockerfile mirrors the exact verified commands, but please treat the first
  deploy as the image's real test.

## Reviewer credentials (seeded, password `demo1234` for all)

- Maya Chen — `maya@ajaia.demo` (owner of one doc, viewer on another)
- Daniel Osei — `daniel@ajaia.demo` (owner of one doc, editor on Maya's)
- Priya Nair — `priya@ajaia.demo` (no access to the other two docs)

## How to evaluate in ~5 minutes

1. `npm install && npm run dev` → open <http://localhost:5173> (or use the live URL).
2. Log in as Maya → create a document → type, format, watch autosave → refresh.
3. Upload a `.txt`/`.md`/`.docx` file (dropzone states supported types) → it opens as an editable doc.
4. Share it with Daniel as **viewer** → log in as Daniel → editor is read-only;
   promote him to **editor** as Maya → he can edit; revoke → access disappears.
5. `npm test` — 8 integration tests (auth, CRUD, sharing permissions, upload, export).

## Working / incomplete / next

- **Working:** everything in the README "Features" list, including the
  Markdown-export stretch goal.
- **Incomplete (deliberate):** no real-time co-editing, comments, version
  history, sign-up/password reset, .docx images/tables, full-CommonMark
  import, or a production database. Details in `ARCHITECTURE.md`.
- **Next 2–4 hours:** presence/conflict handling, version snapshots,
  SQLite behind the existing store interface, login rate-limiting.

## Not included (by design)

- `node_modules/`, `dist/`, and the runtime `data/db.json` are generated
  locally (see `.gitignore`) and excluded from this folder to keep it light —
  `npm install` + `npm run dev` recreates everything, including seed data.
