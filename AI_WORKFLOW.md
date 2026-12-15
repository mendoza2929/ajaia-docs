# AI Workflow Note

I used Muse (OpenCode) as the primary coding assistant for this
assignment, working interactively: I set the scope and architecture, the
model drafted code in bounded pieces, and I reviewed, ran, and corrected each
piece before moving on.

## Where AI materially sped things up

- **Scaffolding the full stack in one pass.** The Express API shape (auth,
  role-guarded document/share routes, upload handling), the JSON store with
  atomic writes, and the seeded demo data were drafted together, which let me
  get an end-to-end vertical slice running in the first hour instead of
  spending it on boilerplate.
- **Conversion utilities.** `.txt`/`.md` → HTML and HTML → Markdown
  converters, plus the allowlist HTML sanitizer, are exactly the kind of
  fiddly, well-specified string code an assistant produces quickly — and just
  as quickly produces subtly wrong. These are also the most unit-tested parts
  of the codebase *because* AI wrote them.
- **Test-first verification.** The integration suite (login, owned-vs-shared
  separation, viewer-403/editor-200, revoke, upload, export) was written
  alongside the API and caught real issues before any UI existed.
- **Docs.** README/ARCHITECTURE drafts were generated from the implemented
  code and then edited for accuracy (e.g. actual bundle size, actual limits).

## What I changed or rejected from AI output

- **Simplified the deployment story.** An early suggestion to run the client
  and server as separate deployables added failure modes; I collapsed it to
  one Express-served artifact (one port, one Dockerfile) so reviewers can run
  `npm start` and be done.
- **Cut scope the model wanted to add.** Real-time presence indicators and a
  comments panel were proposed; I rejected both as time sinks that would have
  traded against tested sharing logic — and avoided *fake* presence, which
  would have been dishonest UI.
- **Rewrote a broken helper.** The generated static-file existence check was
  a nonsensical stub; I replaced it with a direct `fs.existsSync` guard and
  covered the SPA fallback with a live smoke test.
- **Tightened security defaults.** I added the server-side HTML sanitizer on
  every write/import path and token hashing at rest rather than storing raw
  session tokens — AI drafts tend to store first and harden later.

## How I verified correctness

1. **Automated tests:** `npm test` — 8 integration tests boot the real app on
   an ephemeral port and assert HTTP-level behaviour (status codes + payloads),
   including the negative cases (bad password 401, viewer edit 403, editor
   delete 403, non-owner share 403, `.exe` upload 400, script sanitization).
2. **TypeScript + production build:** `tsc --noEmit` clean; `vite build`
   succeeds (one expected TipTap chunk-size warning).
3. **Live smoke test in production mode:** built the client, started
   `npm start` on a scratch port/data file, and exercised login → document
   list → create → SPA deep-link fallback over real HTTP. (Docker is not
   installed on my machine, so the Dockerfile is reviewed but not
   image-tested — stated openly in SUBMISSION.md.)
4. **Reviewer role-play:** re-read the README as a stranger would — seeded
   credentials, the 30-second sharing test, and file-type limits are all
   stated where a reviewer will look first (login screen, upload dropzone).

## Judgment call I want to be transparent about

AI made it cheap to *generate* features, so most of my effort went to the
opposite activity: deciding what **not** to build (real-time collab,
comments, accounts system, a real database) and proving the retained scope
actually works. If AI wrote 80% of the lines, I believe I made 100% of the
scoping calls.
