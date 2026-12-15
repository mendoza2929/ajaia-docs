import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Doc, type User } from './api';
import { Avatar, formatDate, stripHtml } from './components';

interface Props {
  user: User;
  onOpen: (docId: string) => void;
  onLogout: () => void;
  notify: (message: string, isError?: boolean) => void;
}

function DocCard({ doc, onOpen, onRename, onDelete }: {
  doc: Doc;
  onOpen: () => void;
  onRename: (doc: Doc) => void;
  onDelete: (doc: Doc) => void;
}) {
  const excerpt = stripHtml(doc.contentHtml);
  return (
    <div className="doc-card">
      <span className="doc-icon" aria-hidden="true">Doc</span>
      <h3>{doc.title}</h3>
      {excerpt && <p className="excerpt">{excerpt}</p>}
      <div className="meta">
        <span className={`badge ${doc.myRole}`}>{doc.myRole === 'owner' ? 'Owned by you' : doc.myRole}</span>
        {doc.myRole !== 'owner' && <span>Owner: {doc.owner.name}</span>}
        <span>{formatDate(doc.updatedAt)}</span>
        <span className="card-actions">
          {doc.myRole === 'owner' && (
            <>
              <button className="btn secondary small" onClick={() => onRename(doc)}>Rename</button>
              <button className="btn danger-ghost small" onClick={() => onDelete(doc)}>Delete</button>
            </>
          )}
          <button className="btn small" onClick={onOpen}>Open</button>
        </span>
      </div>
    </div>
  );
}

export default function Dashboard({ user, onOpen, onLogout, notify }: Props) {
  const [owned, setOwned] = useState<Doc[]>([]);
  const [shared, setShared] = useState<Doc[]>([]);
  const [tab, setTab] = useState<'mine' | 'shared'>('mine');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [renaming, setRenaming] = useState<{ doc: Doc; title: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.documents();
      setOwned(data.owned);
      setShared(data.shared);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load documents.', true);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { void load(); }, [load]);

  async function handleCreate() {
    setCreating(true);
    try {
      const doc = await api.createDocument();
      onOpen(doc.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create a document.', true);
      setCreating(false);
    }
  }

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const doc = await api.upload(file);
      notify(`Imported “${doc.title}” — you can edit it now.`);
      onOpen(doc.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', true);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleDelete(doc: Doc) {
    if (!window.confirm(`Delete “${doc.title}”? This cannot be undone.`)) return;
    try {
      await api.deleteDocument(doc.id);
      setOwned((prev) => prev.filter((d) => d.id !== doc.id));
      notify(`Deleted “${doc.title}”.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete.', true);
    }
  }

  async function submitRename() {
    if (!renaming) return;
    const title = renaming.title.trim();
    if (!title) { notify('Title cannot be empty.', true); return; }
    try {
      const updated = await api.updateDocument(renaming.doc.id, { title });
      setOwned((prev) => prev.map((d) => (d.id === updated.id ? { ...d, title: updated.title, updatedAt: updated.updatedAt } : d)));
      setRenaming(null);
      notify('Document renamed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not rename.', true);
    }
  }

  const visible = (tab === 'mine' ? owned : shared)
    .filter((d) => d.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div>
      <header className="topbar">
        <span className="brand"><span className="logo-mark" style={{ width: 34, height: 34, fontSize: 16 }}>A</span> Ajaia Docs</span>
        <span className="spacer" />
        <span className="user-chip">
          <Avatar user={user} />
          <span className="who">{user.name}<small>{user.email}</small></span>
        </span>
        <button className="btn secondary small" onClick={onLogout}>Log out</button>
      </header>

      <main className="shell">
        <h2>Your documents</h2>
        <p className="sub">Documents you own and documents shared with you, in one place.</p>

        <div className="action-row">
          <button className="btn" onClick={handleCreate} disabled={creating}>
            {creating ? <><span className="spinner" /> Creating…</> : '+ New document'}
          </button>
          <button className="btn secondary" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? <><span className="spinner dark" /> Importing…</> : 'Upload a file'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.markdown,.docx"
            style={{ display: 'none' }}
            onChange={(e) => void handleUpload(e.target.files?.[0])}
          />
        </div>

        <div
          className={`dropzone${dragging ? ' dragging' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); void handleUpload(e.dataTransfer.files?.[0]); }}
        >
          <span className="doc-icon" style={{ width: 44, height: 44, borderRadius: 10, background: '#e6f4f1', color: '#115e59', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13 }}>↑</span>
          <div>
            <div className="dz-title">Drop a file here to turn it into an editable document</div>
            <div className="dz-sub">Supported: <strong>.txt</strong>, <strong>.md</strong>, <strong>.docx</strong> — up to 10 MB. Converted content is saved as a new document you own.</div>
          </div>
        </div>

        <div className="search-row">
          <div className="tabs" role="tablist" aria-label="Document lists">
            <button className={`tab${tab === 'mine' ? ' active' : ''}`} onClick={() => setTab('mine')}>
              Mine ({owned.length})
            </button>
            <button className={`tab${tab === 'shared' ? ' active' : ''}`} onClick={() => setTab('shared')}>
              Shared with me ({shared.length})
            </button>
          </div>
          <input
            className="input" type="search" placeholder="Search documents…"
            value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search documents"
          />
        </div>

        {loading ? (
          <div className="empty-state"><strong>Loading documents…</strong></div>
        ) : visible.length === 0 ? (
          <div className="empty-state">
            <strong>{search ? 'No documents match your search.' : tab === 'mine' ? 'No documents yet' : 'Nothing has been shared with you yet'}</strong>
            {tab === 'mine' && !search && 'Create a new document or upload a file to get started.'}
            {tab === 'shared' && !search && 'When someone shares a document with this account, it will appear here.'}
          </div>
        ) : (
          <div className="doc-grid">
            {visible.map((doc) => (
              <DocCard
                key={doc.id}
                doc={doc}
                onOpen={() => onOpen(doc.id)}
                onRename={(d) => setRenaming({ doc: d, title: d.title })}
                onDelete={(d) => void handleDelete(d)}
              />
            ))}
          </div>
        )}
      </main>

      {renaming && (
        <div className="modal-backdrop" onClick={() => setRenaming(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Rename document" onClick={(e) => e.stopPropagation()}>
            <h3>Rename document</h3>
            <p className="modal-sub">The new title will be visible to everyone with access.</p>
            <input
              className="input" autoFocus value={renaming.title} maxLength={200}
              onChange={(e) => setRenaming({ ...renaming, title: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') void submitRename(); }}
              aria-label="New title"
            />
            <div className="modal-actions">
              <button className="btn secondary" onClick={() => setRenaming(null)}>Cancel</button>
              <button className="btn" onClick={() => void submitRename()}>Rename</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
