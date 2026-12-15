import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from './app.js';
import { htmlToMd, mdToHtml } from './convert.js';
import { sanitizeHtml } from './security.js';

let server, base, tokens = {};

async function login(email) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'demo1234' }),
  });
  assert.equal(res.status, 200, `login failed for ${email}`);
  const body = await res.json();
  return body.token;
}

function auth(token, extra = {}) {
  return { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...extra };
}

before(async () => {
  const dataFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ajaia-test-')), 'db.json');
  const app = createApp({ dataFile });
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
  tokens.maya = await login('maya@ajaia.demo');
  tokens.daniel = await login('daniel@ajaia.demo');
  tokens.priya = await login('priya@ajaia.demo');
});

after(() => server?.close());

test('health + unauthenticated requests are rejected', async () => {
  assert.equal((await (await fetch(`${base}/api/health`)).json()).ok, true);
  const res = await fetch(`${base}/api/documents`);
  assert.equal(res.status, 401);
});

test('bad password is rejected', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'maya@ajaia.demo', password: 'wrong' }),
  });
  assert.equal(res.status, 401);
});

test('seeded docs: owned vs shared are separated per user', async () => {
  const maya = await (await fetch(`${base}/api/documents`, { headers: auth(tokens.maya) })).json();
  assert.ok(maya.owned.some((d) => d.id === 'doc-welcome'));
  assert.ok(maya.shared.some((d) => d.id === 'doc-roadmap' && d.myRole === 'viewer'));
  assert.ok(![...maya.owned, ...maya.shared].some((d) => d.id === 'doc-template'), 'priya doc must not leak');
});

test('create, edit, and persist a document', async () => {
  const created = await (await fetch(`${base}/api/documents`, {
    method: 'POST', headers: auth(tokens.maya),
    body: JSON.stringify({ title: 'Test doc', contentHtml: '<p>Hello <strong>world</strong></p>' }),
  })).json();
  assert.equal(created.title, 'Test doc');
  assert.equal(created.myRole, 'owner');

  const updated = await (await fetch(`${base}/api/documents/${created.id}`, {
    method: 'PUT', headers: auth(tokens.maya),
    body: JSON.stringify({ title: 'Renamed', contentHtml: '<p>Edited</p><script>alert(1)</script>' }),
  })).json();
  assert.equal(updated.title, 'Renamed');
  assert.ok(!updated.contentHtml.includes('<script'), 'script must be sanitized out');

  const noAccess = await fetch(`${base}/api/documents/${created.id}`, { headers: auth(tokens.priya) });
  assert.equal(noAccess.status, 403);
});

test('sharing: viewer cannot edit, editor can, owner can revoke', async () => {
  const created = await (await fetch(`${base}/api/documents`, {
    method: 'POST', headers: auth(tokens.maya),
    body: JSON.stringify({ title: 'Shared doc' }),
  })).json();

  // Grant Daniel viewer.
  let res = await fetch(`${base}/api/documents/${created.id}/shares`, {
    method: 'POST', headers: auth(tokens.maya),
    body: JSON.stringify({ userId: 'u-daniel', role: 'viewer' }),
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).shares[0].role, 'viewer');

  // Viewer edit attempt is refused by the server.
  res = await fetch(`${base}/api/documents/${created.id}`, {
    method: 'PUT', headers: auth(tokens.daniel),
    body: JSON.stringify({ contentHtml: '<p>hijack</p>' }),
  });
  assert.equal(res.status, 403);

  // Promote to editor -> edit succeeds; non-owner cannot change sharing.
  res = await fetch(`${base}/api/documents/${created.id}/shares/u-daniel`, {
    method: 'PATCH', headers: auth(tokens.maya), body: JSON.stringify({ role: 'editor' }),
  });
  assert.equal(res.status, 200);
  res = await fetch(`${base}/api/documents/${created.id}`, {
    method: 'PUT', headers: auth(tokens.daniel),
    body: JSON.stringify({ contentHtml: '<p>edited by daniel</p>' }),
  });
  assert.equal(res.status, 200);
  res = await fetch(`${base}/api/documents/${created.id}/shares`, {
    method: 'POST', headers: auth(tokens.daniel),
    body: JSON.stringify({ userId: 'u-priya', role: 'viewer' }),
  });
  assert.equal(res.status, 403);

  // Revoke -> Daniel loses access entirely.
  res = await fetch(`${base}/api/documents/${created.id}/shares/u-daniel`, {
    method: 'DELETE', headers: auth(tokens.maya),
  });
  assert.equal(res.status, 200);
  res = await fetch(`${base}/api/documents/${created.id}`, { headers: auth(tokens.daniel) });
  assert.equal(res.status, 403);
});

test('only the owner can delete', async () => {
  const created = await (await fetch(`${base}/api/documents`, {
    method: 'POST', headers: auth(tokens.maya), body: JSON.stringify({ title: 'To delete' }),
  })).json();
  await fetch(`${base}/api/documents/${created.id}/shares`, {
    method: 'POST', headers: auth(tokens.maya),
    body: JSON.stringify({ userId: 'u-daniel', role: 'editor' }),
  });
  const asEditor = await fetch(`${base}/api/documents/${created.id}`, {
    method: 'DELETE', headers: auth(tokens.daniel),
  });
  assert.equal(asEditor.status, 403);
  const asOwner = await fetch(`${base}/api/documents/${created.id}`, {
    method: 'DELETE', headers: auth(tokens.maya),
  });
  assert.equal(asOwner.status, 200);
});

test('upload .md becomes an editable document; .exe is rejected', async () => {
  const form = new FormData();
  form.append('file', new Blob(['# My Import\n\nHello **there**\n\n- one\n- two'], { type: 'text/markdown' }), 'notes.md');
  const res = await fetch(`${base}/api/uploads`, {
    method: 'POST', headers: { authorization: `Bearer ${tokens.maya}` }, body: form,
  });
  assert.equal(res.status, 201);
  const doc = await res.json();
  assert.equal(doc.title, 'notes');
  assert.match(doc.contentHtml, /<h1>My Import<\/h1>/);
  assert.match(doc.contentHtml, /<strong>there<\/strong>/);
  assert.match(doc.contentHtml, /<li>one<\/li>/);

  const bad = new FormData();
  bad.append('file', new Blob(['MZ'], { type: 'application/octet-stream' }), 'evil.exe');
  const badRes = await fetch(`${base}/api/uploads`, {
    method: 'POST', headers: { authorization: `Bearer ${tokens.maya}` }, body: bad,
  });
  assert.equal(badRes.status, 400);
});

test('markdown export + converters + sanitizer units', async () => {
  const res = await fetch(`${base}/api/export/markdown`, {
    method: 'POST', headers: auth(tokens.maya),
    body: JSON.stringify({ contentHtml: '<h1>Title</h1><p>Some <strong>bold</strong> text</p><ul><li>item</li></ul>' }),
  });
  const md = await res.text();
  assert.match(md, /^# Title/m);
  assert.match(md, /\*\*bold\*\*/);
  assert.match(md, /- item/);

  assert.match(mdToHtml('# Hi\n\npara'), /<h1>Hi<\/h1><p>para<\/p>/);
  assert.equal(htmlToMd('<p>x</p>'), 'x\n');
  const cleaned = sanitizeHtml('<p onclick="evil()">ok</p><iframe src="x"></iframe><a href="javascript:alert(1)">bad</a>');
  assert.ok(!cleaned.includes('onclick'));
  assert.ok(!cleaned.includes('iframe'));
  assert.ok(!cleaned.includes('javascript:'));
});
