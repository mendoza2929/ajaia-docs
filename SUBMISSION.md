# Ajaia Docs — Submission

Submitted by: Reuel Mendoza

## Links

This submission is this GitHub repository: https://github.com/mendoza2929/ajaia-docs

- Live app: https://ajaia-docs-pusi.onrender.com/
- Walkthrough video: https://drive.google.com/file/d/14B56gZ1dQovfGXLnh0XqKyERKvLrHp8f/view?usp=sharing (also in `VIDEO_LINK.txt`; backup copy attached to GitHub Release `submission-v1`)
- AI workflow note: https://github.com/mendoza2929/ajaia-docs/blob/main/AI_WORKFLOW.md
- Architecture note: https://github.com/mendoza2929/ajaia-docs/blob/main/ARCHITECTURE.md

Note: the free Render plan sleeps when idle, so the first load can take about a minute. That is normal.

## What is inside this submission

- `README.md` — how to run the project, demo accounts, and features
- `ARCHITECTURE.md` — how the app is built, my tradeoffs, and what I would do next
- `AI_WORKFLOW.md` — how I used AI help, what I changed, and how I checked the work
- `SUBMISSION.md` — this file
- `VIDEO_LINK.txt` — walkthrough video link (same as above)
- `WALKTHROUGH_SCRIPT.md` — script I used for the video
- `PLAN.md` — my plan before I started coding
- `client/` — frontend code (React + Vite + TypeScript)
- `server/` — backend code (Express) and automated tests
- `scripts/` — script that runs the frontend and backend together for local development
- `package.json` and `package-lock.json` — dependencies and scripts
- `vite.config.ts`, `tsconfig.json` — build and TypeScript settings
- `Dockerfile`, `render.yaml` — deployment files for Render

## Demo accounts

Password for all accounts: `demo1234`

- Maya Chen — maya@ajaia.demo — owns "Welcome to Ajaia Docs", viewer on Daniel's doc
- Daniel Osei — daniel@ajaia.demo — owns "Q3 Roadmap notes", editor on Maya's doc
- Priya Nair — priya@ajaia.demo — owns a template, has no access to the other docs

## How to check the app

On the live link:

1. Log in as Maya.
2. Make a new document. Type something and try bold, italic, headings, and lists. Watch the "Saved" status.
3. Refresh the page. The content should still be there.
4. Upload a .txt, .md, or .docx file. It becomes a new editable document.
5. Open "Welcome to Ajaia Docs" and click Share. Change Daniel to viewer, then log in as Daniel and open the doc. It is read-only.
6. As Maya, change Daniel back to editor. He can edit now, but he still cannot share or delete.
7. As Maya, remove Daniel. The doc disappears from his list.

On your own machine (needs Node.js 20 or newer):

```bash
npm install
npm run dev
```

Open http://localhost:5173

To run the tests:

```bash
npm test
```

## What the app can do

- Create, rename, open, save (autosave), and delete documents
- Bold, italic, underline, strikethrough, headings, bullet and numbered lists, undo/redo
- Upload .txt, .md, and .docx files (max 10 MB) and turn them into editable documents
- Share documents with viewer or editor roles; the server enforces this, not just the UI
- Separate lists for "Mine" and "Shared with me"
- Data stays after refresh/restart (JSON file store)
- Export a document as Markdown

## What I did not finish on purpose

I had limited time, so I focused on a complete core flow instead of many half-finished features. Not included:

- Real-time co-editing (if two people edit at the same time, the last save wins)
- Comments and version history
- Sign-up, password reset, or OAuth login (only the seeded demo accounts)
- Images inside .docx files (text and structure are kept, images are dropped)
- Full Markdown support on import (only headings, lists, quotes, bold/italic/code)
- A production database (I used a JSON file because it is simple and runs anywhere)

With 2 to 4 more hours I would add version history, move the JSON store to SQLite, and add conflict handling for simultaneous edits.

## AI use

I used an AI coding assistant (Muse in OpenCode) to help draft code, converters, tests, and docs faster. I reviewed the output, changed or removed parts I did not agree with, and checked everything with automated tests and by running the app. Details are in `AI_WORKFLOW.md`.

## Files I did not include

These are generated on my machine and are not in the repository. The app recreates them:

- `node_modules/` — from `npm install`
- `dist/` — from `npm run build`
- `data/db.json` — created on first run with the demo accounts
- `.git/` — local Git history

To run it yourself: `npm install` then `npm run dev` (see `README.md`). The walkthrough MP4 is not committed to git; it is attached to Release `submission-v1` so the video link above works from GitHub alone.
