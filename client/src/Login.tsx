import { useState } from 'react';
import { api, type User } from './api';
import { Avatar } from './components';

const SEED_ACCOUNTS: Pick<User, 'id' | 'name' | 'email' | 'color'>[] = [
  { id: 'u-maya', name: 'Maya Chen', email: 'maya@ajaia.demo', color: '#0f766e' },
  { id: 'u-daniel', name: 'Daniel Osei', email: 'daniel@ajaia.demo', color: '#b45309' },
  { id: 'u-priya', name: 'Priya Nair', email: 'priya@ajaia.demo', color: '#7c3aed' },
];

export default function Login({ onLoggedIn }: { onLoggedIn: (user: User) => void }) {
  const [email, setEmail] = useState(SEED_ACCOUNTS[0].email);
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(SEED_ACCOUNTS[0].id);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { user } = await api.login(email.trim(), password);
      onLoggedIn(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  function pick(account: (typeof SEED_ACCOUNTS)[number]) {
    setSelected(account.id);
    setEmail(account.email);
    setPassword('demo1234');
    setError(null);
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div>
          <span className="logo-mark">A</span>
          <h1>Ajaia Docs</h1>
          <p className="lede">
            A lightweight collaborative document editor. Create and edit rich-text
            documents, import files as editable drafts, and share them with
            viewer or editor access.
          </p>
          <ul className="feature-list">
            <li>Bold, italic, headings, lists and more — with autosave</li>
            <li>Upload .txt, .md or .docx and keep editing</li>
            <li>Share with clear owner, editor and viewer roles</li>
          </ul>
        </div>
        <form onSubmit={submit} noValidate>
          <p className="hint" style={{ marginTop: 0 }}>
            Seeded demo accounts (password <strong>demo1234</strong>) — pick one to
            explore owned vs shared documents:
          </p>
          <div style={{ display: 'grid', gap: 8 }}>
            {SEED_ACCOUNTS.map((account) => (
              <button
                type="button"
                key={account.id}
                className={`seed-user${selected === account.id ? ' selected' : ''}`}
                onClick={() => pick(account)}
              >
                <Avatar user={account} />
                <span>
                  <span className="name">{account.name}</span>
                  <br />
                  <span className="email">{account.email}</span>
                </span>
              </button>
            ))}
          </div>
          <label className="field-label" htmlFor="email">Email</label>
          <input
            id="email" className="input" type="email" autoComplete="username"
            value={email} onChange={(e) => setEmail(e.target.value)} required
          />
          <label className="field-label" htmlFor="password">Password</label>
          <input
            id="password" className="input" type="password" autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} required
          />
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%', marginTop: 20, padding: '11px 14px' }}>
            {busy ? <><span className="spinner" /> Signing in…</> : 'Log in'}
          </button>
        </form>
      </div>
    </div>
  );
}
