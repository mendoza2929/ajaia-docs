# Ajaia Docs — Collaborative Document Editor

Hi, I'm Reuel Mendoza. This is Ajaia Docs, a small Google Docs–style editor
I built for this assignment. You can create and edit documents, upload a
.txt, .md, or .docx file and keep editing it, and share documents with
viewer or editor roles. It runs locally with one `npm install` — no paid
services or API keys needed.

**Live demo:** https://ajaia-docs-pusi.onrender.com/ ·
**Repository:** https://github.com/mendoza2929/ajaia-docs ·
**Walkthrough video:** https://github.com/mendoza2929/ajaia-docs/releases/download/submission-v1/ajaia-docs-walkthrough.mp4

## Quick start

Requirements: **Node.js 20+** (developed on Node 24).

```bash
npm install
npm run dev
```

Then open:

- App (Vite dev server): <http://localhost:5173>
- API health check: <http://localhost:8080/api/health>

On first run the server seeds three demo accounts and sample documents into
`data/db.json` (created automatically; delete the file to re-seed).

### Seeded accounts (password for all: `demo1234`)

| User | Email | What to see |
|---|---|---|
| Maya Chen | `maya@ajaia.demo` | Owns “Welcome to Ajaia Docs”; is a **viewer** on Daniel’s doc |
| Daniel Osei | `daniel@ajaia.demo` | Owns “Q3 Roadmap notes”; is an **editor** on Maya’s doc |
| Priya Nair | `priya@ajaia.demo` | Owns a template; has **no** access to the other two docs |

**30-second sharing test:** log in as Maya → open *Q3 Roadmap notes* (Shared
with me tab) → confirm it is read-only. Log out, log in as Daniel → open the
same doc → edit freely. Then, as Daniel, open *Welcome to Ajaia Docs* →
**Share** → change Maya’s role or remove her → log back in as Maya and see the
document change/disappear.

### Production mode (single port, as deployed)

```bash
npm run build   # builds the client into dist/
npm start       # Express serves the API and the built client on $PORT (default 8080)
```

Open <http://localhost:8080>.

### Tests

```bash
npm test        # node:test integration suite (boots the real API on an ephemeral port)
```

## Features

- **Documents:** create, rename (dashboard + editor title), delete (owner
  only), search, and see owned vs. shared documents in separate tabs with
  role badges.
- **Editor (TipTap):** bold, italic, underline, strikethrough, H1–H3,
  normal text, bulleted/numbered lists, blockquote/code via keyboard, undo &
  redo, word count, and debounced **autosave** with a save-status indicator.
  Pending edits are flushed when navigating back.
- **File upload:** drag-and-drop or file picker converts a file into a **new
  editable document you own**. Supported types are **`.txt`, `.md`, and
  `.docx` only** (max 10 MB) — stated in the UI. `.docx` images are dropped
  (see *Limitations*). `.md` import supports headings, lists, quotes, hr, and
  inline bold/italic/strike/code (a predictable subset, not full CommonMark).
- **Sharing:** the owner grants/revokes access and sets **viewer** or
  **editor** roles from the Share dialog. Viewers get a read-only editor and
  the server rejects their write attempts (403); editors can edit but cannot
  share or delete.
- **Export (stretch):** *Export .md* downloads the current document as
  Markdown (headings, lists, bold/italic/strike, code, quotes, links).
- **Persistence:** documents, shares, users, and sessions persist in a JSON
  file store and survive restarts/refreshes.

## Deployment

- **Docker:** `docker build -t ajaia-docs . && docker run -p 8080:8080 ajaia-docs`
  (renders `render.yaml` is included for a one-blueprint Render deploy).
- Any Node host works with `npm install --omit=dev` + `npm run build` +
  `npm start`. Set `PORT` and optionally `DATA_FILE` (path to the JSON store).

> ⚠️ The store is a single local file. On ephemeral hosts (e.g. free-tier
> containers) data resets on redeploy. Mount a volume over `data/` or follow
> the migration path in `ARCHITECTURE.md`.

## Project layout

```
server/   Express API: app.js (routes), db.js (JSON store + seed), convert.js
          (txt/md/docx → HTML, HTML → Markdown), security.js (hashing, sessions,
          HTML sanitizer), app.test.js (integration tests)
client/   React + Vite + TypeScript UI (src/App.tsx, Dashboard.tsx, Editor.tsx,
          ShareDialog.tsx, Login.tsx, api.ts)
scripts/  Cross-platform dev runner (API + Vite together)
Dockerfile, render.yaml   Deployment definitions
```

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | API (:8080, watch) + Vite (:5173) together |
| `npm run dev:server` / `dev:client` | Run either side alone |
| `npm run build` | Production client build into `dist/` |
| `npm start` | Production server (API + static client) |
| `npm test` | Integration tests |

## Limitations & intentional scope cuts

- **No real-time co-editing, comments, or version history** — last-write-wins
  autosave. These were deliberately deprioritized for the timebox; see
  `ARCHITECTURE.md` for what would come next.
- **Auth is a demo**: seeded accounts only, no sign-up, password reset, or
  OAuth. `/api/users` exposes the seeded directory to logged-in users so the
  share picker works.
- **.docx fidelity**: text structure survives via Mammoth; images, tables,
  and exotic styling are stripped by the sanitizer.
- **JSON store**: single-process, serialized atomic writes. Fine for a demo,
  not a horizontally-scaled production database.
- **Markdown import** is a line-based subset parser, not CommonMark.

## Troubleshooting

- *Port already in use:* set `PORT=9000 npm start` (and for dev, change the
  Vite proxy target in `vite.config.ts`).
- *Fresh seed:* stop the server and delete `data/db.json`, then restart.
- *“Unsupported file type”:* only `.txt`, `.md`, `.markdown`, `.docx` (≤10 MB).
