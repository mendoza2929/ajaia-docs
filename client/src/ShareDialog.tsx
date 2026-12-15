import { useMemo, useState } from 'react';
import { api, type Doc, type User } from './api';
import { Avatar } from './components';

interface Props {
  doc: Doc;
  allUsers: User[];
  currentUser: User;
  onClose: () => void;
  onUpdated: (doc: Doc) => void;
  notify: (message: string, isError?: boolean) => void;
}

export default function ShareDialog({ doc, allUsers, currentUser, onClose, onUpdated, notify }: Props) {
  const [busy, setBusy] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<'viewer' | 'editor'>('editor');

  const sharedIds = useMemo(() => new Set(doc.shares.map((s) => s.user.id)), [doc.shares]);
  const candidates = allUsers.filter(
    (u) => u.id !== currentUser.id && u.id !== doc.owner.id && !sharedIds.has(u.id),
  );

  async function run(action: () => Promise<Doc>, successMessage: string) {
    setBusy(true);
    try {
      const updated = await action();
      onUpdated(updated);
      notify(successMessage);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Something went wrong.', true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Share document" onClick={(e) => e.stopPropagation()}>
        <h3>Share “{doc.title}”</h3>
        <p className="modal-sub">
          The owner controls access. Editors can edit; viewers get a read-only document.
        </p>

        <div className="share-row" style={{ borderTop: 'none' }}>
          <Avatar user={doc.owner} />
          <div className="who">
            <div className="name">{doc.owner.name} (you / owner)</div>
            <div className="email">{doc.owner.email}</div>
          </div>
          <span className="badge owner">Owner</span>
        </div>

        {doc.shares.map((share) => (
          <div className="share-row" key={share.user.id}>
            <Avatar user={share.user} />
            <div className="who">
              <div className="name">{share.user.name}</div>
              <div className="email">{share.user.email}</div>
            </div>
            <select
              aria-label={`Role for ${share.user.name}`}
              value={share.role}
              disabled={busy}
              onChange={(e) => {
                const role = e.target.value as 'viewer' | 'editor';
                void run(() => api.setShareRole(doc.id, share.user.id, role), `${share.user.name} is now a ${role}.`);
              }}
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
            <button
              className="btn danger-ghost small"
              disabled={busy}
              onClick={() => void run(() => api.removeShare(doc.id, share.user.id), `Access removed for ${share.user.name}.`)}
            >
              Remove
            </button>
          </div>
        ))}

        {candidates.length > 0 ? (
          <div className="share-add">
            <select
              aria-label="User to share with"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              <option value="">Choose a person…</option>
              {candidates.map((u) => (
                <option key={u.id} value={u.id}>{u.name} — {u.email}</option>
              ))}
            </select>
            <select
              aria-label="Role to grant"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as 'viewer' | 'editor')}
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              className="btn"
              disabled={busy || !selectedUserId}
              onClick={() => {
                const target = candidates.find((u) => u.id === selectedUserId);
                void run(
                  () => api.share(doc.id, selectedUserId, selectedRole),
                  `Shared with ${target?.name ?? 'user'} as ${selectedRole}.`,
                );
                setSelectedUserId('');
              }}
            >
              {busy ? '…' : 'Share'}
            </button>
          </div>
        ) : (
          <p className="hint" style={{ marginTop: 16 }}>
            Everyone with an account already has access to this document.
          </p>
        )}

        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
