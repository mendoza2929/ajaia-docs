import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import { createStore } from './db.js';
import { verifyPassword, newToken, sanitizeHtml } from './security.js';
import { txtToHtml, mdToHtml, htmlToMd } from './convert.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

const MAX_CONTENT_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.txt', '.md', '.markdown', '.docx'];

function httpError(res, status, message) {
  return res.status(status).json({ error: message });
}

function validateTitle(title) {
  if (typeof title !== 'string') return 'Title must be text.';
  const t = title.trim();
  if (!t) return 'Title cannot be empty.';
  if (t.length > 200) return 'Title is too long (max 200 characters).';
  return null;
}

export function createApp({ dataFile } = {}) {
  const store = createStore(dataFile ?? process.env.DATA_FILE ?? path.join(rootDir, 'data', 'db.json'));
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '3mb' }));

  // ---- auth -------------------------------------------------------------
  function requireAuth(req, res, next) {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const user = store.userForToken(token);
    if (!user) return httpError(res, 401, 'Please log in to continue.');
    req.user = user;
    req.token = token;
    next();
  }

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return httpError(res, 400, 'Email and password are required.');
    }
    const user = store.findUserByEmail(email.trim());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return httpError(res, 401, 'Invalid email or password.');
    }
    const token = newToken();
    store.createSession(user.id, token).then(() =>
      res.json({ token, user: store.publicUser(user) }));
  });

  app.post('/api/auth/logout', requireAuth, (req, res) => {
    store.destroySession(req.token).then(() => res.json({ ok: true }));
  });

  app.get('/api/auth/me', requireAuth, (req, res) =>
    res.json({ user: store.publicUser(req.user) }));

  app.get('/api/users', requireAuth, (_req, res) => res.json({ users: store.listUsers() }));

  // ---- documents ----------------------------------------------------------
  app.get('/api/documents', requireAuth, (req, res) =>
    res.json(store.documentsFor(req.user.id)));

  app.post('/api/documents', requireAuth, async (req, res) => {
    const { title, contentHtml } = req.body ?? {};
    const finalTitle = title === undefined ? 'Untitled document' : title;
    const err = validateTitle(finalTitle);
    if (err) return httpError(res, 400, err);
    if (contentHtml !== undefined && (typeof contentHtml !== 'string' || contentHtml.length > MAX_CONTENT_BYTES)) {
      return httpError(res, 400, 'Document content is too large.');
    }
    const doc = await store.createDocument(req.user.id, { title: finalTitle.trim(), contentHtml });
    res.status(201).json(store.docView(doc, req.user.id));
  });

  // Resolve a document + caller's role, sending the right error otherwise.
  function loadDoc(req, res, roles) {
    const doc = store.findDoc(req.params.id);
    if (!doc) { httpError(res, 404, 'Document not found.'); return null; }
    const role = store.roleFor(doc, req.user.id);
    if (!role) { httpError(res, 403, 'You do not have access to this document.'); return null; }
    if (roles && !roles.includes(role)) {
      httpError(res, 403, role === 'viewer'
        ? 'Viewers cannot edit this document.'
        : 'Only the owner can do that.');
      return null;
    }
    return { doc, role };
  }

  app.get('/api/documents/:id', requireAuth, (req, res) => {
    const loaded = loadDoc(req, res);
    if (!loaded) return;
    res.json(store.docView(loaded.doc, req.user.id));
  });

  app.put('/api/documents/:id', requireAuth, async (req, res) => {
    const loaded = loadDoc(req, res, ['owner', 'editor']);
    if (!loaded) return;
    const { title, contentHtml } = req.body ?? {};
    if (title === undefined && contentHtml === undefined) {
      return httpError(res, 400, 'Nothing to update.');
    }
    if (title !== undefined) {
      const err = validateTitle(title);
      if (err) return httpError(res, 400, err);
    }
    if (contentHtml !== undefined && (typeof contentHtml !== 'string' || contentHtml.length > MAX_CONTENT_BYTES)) {
      return httpError(res, 400, 'Document content is too large.');
    }
    const doc = await store.updateDocument(loaded.doc, {
      title: title === undefined ? undefined : title.trim(), contentHtml,
    });
    res.json(store.docView(doc, req.user.id));
  });

  app.delete('/api/documents/:id', requireAuth, async (req, res) => {
    const loaded = loadDoc(req, res, ['owner']);
    if (!loaded) return;
    await store.deleteDocument(loaded.doc);
    res.json({ ok: true });
  });

  // ---- sharing (owner only) ----------------------------------------------
  app.post('/api/documents/:id/shares', requireAuth, async (req, res) => {
    const loaded = loadDoc(req, res, ['owner']);
    if (!loaded) return;
    const { userId, role } = req.body ?? {};
    if (!['viewer', 'editor'].includes(role)) return httpError(res, 400, 'Role must be viewer or editor.');
    if (!store.findUser(userId)) return httpError(res, 404, 'User not found.');
    if (userId === loaded.doc.ownerId) return httpError(res, 400, 'The owner already has full access.');
    const doc = await store.setShare(loaded.doc, userId, role);
    res.json(store.docView(doc, req.user.id));
  });

  app.patch('/api/documents/:id/shares/:userId', requireAuth, async (req, res) => {
    const loaded = loadDoc(req, res, ['owner']);
    if (!loaded) return;
    const { role } = req.body ?? {};
    if (!['viewer', 'editor'].includes(role)) return httpError(res, 400, 'Role must be viewer or editor.');
    if (!loaded.doc.shares.some((s) => s.userId === req.params.userId)) {
      return httpError(res, 404, 'That user does not have access to share.');
    }
    const doc = await store.setShare(loaded.doc, req.params.userId, role);
    res.json(store.docView(doc, req.user.id));
  });

  app.delete('/api/documents/:id/shares/:userId', requireAuth, async (req, res) => {
    const loaded = loadDoc(req, res, ['owner']);
    if (!loaded) return;
    const doc = await store.removeShare(loaded.doc, req.params.userId);
    res.json(store.docView(doc, req.user.id));
  });

  // ---- export ---------------------------------------------------------------
  app.post('/api/export/markdown', requireAuth, (req, res) => {
    const { contentHtml } = req.body ?? {};
    if (typeof contentHtml !== 'string') return httpError(res, 400, 'contentHtml is required.');
    res.type('text/markdown; charset=utf-8').send(htmlToMd(sanitizeHtml(contentHtml)));
  });

  // ---- upload: .txt / .md / .docx -> new editable document -------------------
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  app.post('/api/uploads', requireAuth, upload.single('file'), async (req, res) => {
    if (!req.file) return httpError(res, 400, 'No file was uploaded.');
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return httpError(res, 400, 'Unsupported file type. Upload a .txt, .md, or .docx file.');
    }
    let contentHtml;
    try {
      if (ext === '.docx') {
        const result = await mammoth.convertToHtml({ buffer: req.file.buffer });
        contentHtml = sanitizeHtml(result.value);
      } else {
        const text = req.file.buffer.toString('utf8');
        contentHtml = ext === '.txt' ? txtToHtml(text) : mdToHtml(text);
      }
    } catch {
      return httpError(res, 400, 'Could not read that file. It may be corrupted.');
    }
    const baseTitle = path.basename(req.file.originalname, ext).trim() || 'Imported document';
    const doc = await store.createDocument(req.user.id, {
      title: baseTitle.slice(0, 200), contentHtml,
    });
    res.status(201).json(store.docView(doc, req.user.id));
  });

  app.use('/api', (_req, res) => httpError(res, 404, 'Not found.'));

  // ---- static client (production) --------------------------------------------
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Error handler: multer size/type errors etc. become clean JSON.
  app.use((err, _req, res, _next) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return httpError(res, 400, 'File is too large (max 10 MB).');
    console.error('[api] unhandled error:', err);
    httpError(res, 500, 'Something went wrong on the server.');
  });

  return app;
}
