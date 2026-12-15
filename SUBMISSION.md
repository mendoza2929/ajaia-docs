# Ajaia Docs — Submission

**Submitted by:** Reuel Mendoza

## Submission links

Complete these three links before sending the assessment:

- **Google Drive folder:** _TODO — paste the “Anyone with the link can view” Drive folder URL here and in the submission form._
- **Live product URL:** https://ajaia-docs-pusi.onrender.com/ (Render, Docker deployment; free tier may take ~1 minute to wake on first load)
- **Walkthrough video:** https://files.catbox.moe/y8aj8d.mp4 (also in `VIDEO_LINK.txt`) — 4:13 narrated walkthrough covering the main flow, upload, sharing roles, architecture, AI workflow, and deliberate gaps

## Exactly what is included in this submission

| Included item | Description |
|---|---|
| `README.md` | Setup/run instructions, seeded accounts, features, deployment, and limitations |
| `ARCHITECTURE.md` | Architecture and product/engineering tradeoffs, what's working, incomplete, and next |
| `AI_WORKFLOW.md` | AI tools used, where AI helped, what was changed/rejected, and verification |
| `SUBMISSION.md` | This submission manifest |
| `VIDEO_LINK.txt` | Walkthrough video URL (to be completed before submitting) |
| `WALKTHROUGH_SCRIPT.md` | Optional 3–5 minute walkthrough script and shot list |
| `PLAN.md` | Optional delivery plan written before implementation |
| `client/` | React + Vite + TypeScript client source code |
| `server/` | Express API source code and automated integration tests |
| `scripts/` | Cross-platform local development runner |
| `package.json` | Project scripts and dependencies |
| `package-lock.json` | Locked dependency versions for reproducible installation |
| `vite.config.ts` | Vite development and production build configuration |
| `tsconfig.json` | TypeScript configuration |
| `Dockerfile` | Single-container production deployment definition |
| `render.yaml` | Optional Render deployment blueprint |
| `.dockerignore` | Docker build exclusions |
| `.gitignore` | Generated/local file exclusions |

## Reviewer accounts

Password for all seeded accounts: **`demo1234`**

| User | Email | Reviewer purpose |
|---|---|---|
| Maya Chen | `maya@ajaia.demo` | Owns “Welcome to Ajaia Docs”; viewer on Daniel's document |
| Daniel Osei | `daniel@ajaia.demo` | Owns “Q3 Roadmap notes”; editor on Maya's document |
| Priya Nair | `priya@ajaia.demo` | Owns a template and has no access to the other seeded documents |

## How to evaluate

### Live deployment

1. Open the live product URL above.
2. Log in as Maya Chen.
3. Create a document, apply formatting, and confirm that it autosaves.
4. Refresh the document and confirm the content remains.
5. Upload a `.txt`, `.md`, or `.docx` file and confirm it opens as an editable document.
6. Share the document with Daniel Osei as a viewer, then log in as Daniel and confirm it is read-only.
7. Promote Daniel to editor as the owner and confirm he can edit.
8. Revoke Daniel's access and confirm the document disappears from his account.

### Local evaluation

Requirements: **Node.js 20 or newer**.

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

Production mode:

```bash
npm run build
npm start
```

Then open <http://localhost:8080>.

Automated tests:

```bash
npm test
```

## Assessment coverage

- Create, rename, open, save, and delete documents
- Rich text: bold, italic, underline, strikethrough, headings, paragraphs, bullet lists, numbered lists, undo, and redo
- Autosave with visible save status
- Upload `.txt`, `.md`, and `.docx` files (maximum 10 MB) as editable documents
- Owner-controlled sharing with viewer and editor roles
- Server-side sharing/permission enforcement
- Separate owned and shared document lists
- Persistence across refreshes and restarts
- Validation and error handling
- Automated integration tests
- Markdown export as the stretch feature

## Working, incomplete, and next steps

### Working

The features listed above are implemented end to end, including authentication with seeded users, document persistence, file conversion, sharing permissions, Markdown export, automated tests, and deployment configuration.

### Intentionally incomplete

- No real-time collaborative editing; simultaneous saves use last-write-wins
- No comments, suggestions, or version history
- No public sign-up, password reset, or OAuth
- `.docx` images and some complex formatting are not preserved
- Markdown import supports a predictable subset rather than full CommonMark
- The JSON file store is intended for single-process/demo deployment

### Next with 2–4 more hours

1. Add document version history.
2. Add presence and conflict handling, or real-time collaboration.
3. Migrate the JSON store to SQLite/Postgres behind the existing store interface.
4. Add account sign-up, recovery, and login rate limiting.

## Files intentionally not included

These generated or local-only artifacts are excluded from the Google Drive submission because reviewers can recreate them with the instructions above:

- `node_modules/`
- `dist/`
- `data/db.json`
- `.git/`

No separate GitHub repository is required by the assessment brief. The complete source code is included in this submission folder.

## Final pre-submission checklist for Reuel

- [x] Deploy the application and insert the live URL above
- [x] Record the walkthrough video and insert its URL above and in `VIDEO_LINK.txt`
- [ ] Upload the clean submission folder to Google Drive
- [ ] Set Google Drive sharing to **Anyone with the link → Viewer**
- [ ] Paste the Google Drive, live product, and video links into the assessment form
