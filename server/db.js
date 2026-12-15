import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword, hashToken, sanitizeHtml } from './security.js';

export const DEMO_PASSWORD = 'demo1234';

const SEED_USERS = [
  { id: 'u-maya', name: 'Maya Chen', email: 'maya@ajaia.demo', color: '#0f766e' },
  { id: 'u-daniel', name: 'Daniel Osei', email: 'daniel@ajaia.demo', color: '#b45309' },
  { id: 'u-priya', name: 'Priya Nair', email: 'priya@ajaia.demo', color: '#7c3aed' },
];

function seedState() {
  const now = new Date().toISOString();
  const users = SEED_USERS.map((u) => ({ ...u, passwordHash: hashPassword(DEMO_PASSWORD) }));
  const documents = [
    {
      id: 'doc-welcome', title: 'Welcome to Ajaia Docs', ownerId: 'u-maya',
      contentHtml: '<h1>Welcome to Ajaia Docs</h1><p>This is a <strong>seeded document</strong> owned by Maya Chen and shared with Daniel as an editor.</p><h2>Try it</h2><ul><li>Select text and apply <em>formatting</em> from the toolbar</li><li>Watch the save indicator — edits autosave</li><li>Use <strong>Share</strong> to grant access with a viewer or editor role</li></ul><p>Log in as Priya to see a document you do <u>not</u> have access to disappear entirely.</p>',
      createdAt: now, updatedAt: now,
      shares: [{ userId: 'u-daniel', role: 'editor' }],
    },
    {
      id: 'doc-roadmap', title: 'Q3 Roadmap notes', ownerId: 'u-daniel',
      contentHtml: '<h1>Q3 Roadmap notes</h1><p>Owned by Daniel Osei. Maya has <strong>viewer</strong> access — open it as Maya and confirm the editor is read-only.</p><ol><li>Ship the collaborative editor slice</li><li>Pilot with two internal teams</li><li>Decide on real-time collaboration</li></ol>',
      createdAt: now, updatedAt: now,
      shares: [{ userId: 'u-maya', role: 'viewer' }],
    },
    {
      id: 'doc-template', title: 'Meeting notes — template', ownerId: 'u-priya',
      contentHtml: '<h2>Meeting notes</h2><p><strong>Date:</strong> </p><h3>Agenda</h3><ul><li>Updates</li><li>Decisions needed</li></ul><h3>Notes</h3><p></p>',
      createdAt: now, updatedAt: now, shares: [],
    },
  ];
  return { users, documents, sessions: {} };
}

/**
 * Tiny JSON-file store. Writes are serialized through a promise chain and
 * persisted atomically (write temp file + rename) so a crash cannot leave a
 * torn file. Suitable for a single-process demo; the README documents the
 * migration path to SQLite/Postgres. Data dirs in containers need a volume
 * or the data resets on redeploy.
 */
export function createStore(dataFile) {
  let state;
  if (fs.existsSync(dataFile)) {
    state = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    for (const k of ['users', 'documents']) if (!Array.isArray(state[k])) state[k] = [];
    if (!state.sessions || typeof state.sessions !== 'object') state.sessions = {};
  } else {
    state = seedState();
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify(state, null, 2));
  }

  let writeChain = Promise.resolve();
  function persist() {
    const snapshot = JSON.stringify(state, null, 2);
    writeChain = writeChain.then(() => {
      const tmp = `${dataFile}.tmp`;
      fs.writeFileSync(tmp, snapshot);
      fs.renameSync(tmp, dataFile);
    }).catch((err) => console.error('[store] persist failed:', err));
    return writeChain;
  }

  const nowIso = () => new Date().toISOString();
  const findUser = (id) => state.users.find((u) => u.id === id);
  const findDoc = (id) => state.documents.find((d) => d.id === id);

  function publicUser(u) {
    return u ? { id: u.id, name: u.name, email: u.email, color: u.color } : null;
  }

  function roleFor(doc, userId) {
    if (!doc || !userId) return null;
    if (doc.ownerId === userId) return 'owner';
    return doc.shares.find((s) => s.userId === userId)?.role ?? null;
  }

  function docView(doc, userId) {
    const myRole = roleFor(doc, userId);
    return {
      id: doc.id, title: doc.title, contentHtml: doc.contentHtml,
      createdAt: doc.createdAt, updatedAt: doc.updatedAt,
      owner: publicUser(findUser(doc.ownerId)),
      myRole,
      shares: myRole === 'owner'
        ? doc.shares.map((s) => ({ user: publicUser(findUser(s.userId)), role: s.role }))
        : [],
    };
  }

  return {
    state, persist, findUser, findDoc, roleFor, docView, publicUser,
    listUsers: () => state.users.map(publicUser),
    findUserByEmail: (email) => state.users.find((u) => u.email.toLowerCase() === email.toLowerCase()),

    createSession(userId, token) {
      state.sessions[hashToken(token)] = { userId, expiresAt: Date.now() + 7 * 24 * 3600 * 1000 };
      return persist();
    },
    userForToken(token) {
      if (!token) return null;
      const session = state.sessions[hashToken(token)];
      if (!session) return null;
      if (session.expiresAt < Date.now()) { delete state.sessions[hashToken(token)]; return null; }
      return findUser(session.userId) ?? null;
    },
    destroySession(token) {
      if (token) delete state.sessions[hashToken(token)];
      return persist();
    },

    createDocument(ownerId, { title, contentHtml }) {
      const doc = {
        id: crypto.randomUUID(), title, ownerId,
        contentHtml: sanitizeHtml(contentHtml || '<p></p>') || '<p></p>',
        createdAt: nowIso(), updatedAt: nowIso(), shares: [],
      };
      state.documents.unshift(doc);
      return persist().then(() => doc);
    },

    updateDocument(doc, { title, contentHtml }) {
      if (title !== undefined) doc.title = title;
      if (contentHtml !== undefined) doc.contentHtml = sanitizeHtml(contentHtml) || '<p></p>';
      doc.updatedAt = nowIso();
      return persist().then(() => doc);
    },

    deleteDocument(doc) {
      state.documents = state.documents.filter((d) => d.id !== doc.id);
      return persist();
    },

    setShare(doc, userId, role) {
      const existing = doc.shares.find((s) => s.userId === userId);
      if (existing) existing.role = role;
      else doc.shares.push({ userId, role });
      return persist().then(() => doc);
    },

    removeShare(doc, userId) {
      doc.shares = doc.shares.filter((s) => s.userId !== userId);
      return persist().then(() => doc);
    },

    documentsFor(userId) {
      const owned = [], shared = [];
      for (const doc of state.documents) {
        const role = roleFor(doc, userId);
        if (!role) continue;
        const view = docView(doc, userId);
        if (role === 'owner') owned.push(view); else shared.push(view);
      }
      const byUpdated = (a, b) => b.updatedAt.localeCompare(a.updatedAt);
      return { owned: owned.sort(byUpdated), shared: shared.sort(byUpdated) };
    },
  };
}
