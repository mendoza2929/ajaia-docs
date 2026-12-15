import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getToken, type User } from './api';
import Login from './Login';
import Dashboard from './Dashboard';
import Editor from './Editor';

type View = { kind: 'dashboard' } | { kind: 'editor'; docId: string };

function viewFromUrl(): View {
  const match = window.location.pathname.match(/^\/docs\/([^/]+)$/);
  return match ? { kind: 'editor', docId: decodeURIComponent(match[1]) } : { kind: 'dashboard' };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState<View>(() => viewFromUrl());
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  // Restore the session on load ( survives refresh via the stored token ).
  useEffect(() => {
    (async () => {
      if (!getToken()) { setBooting(false); return; }
      try {
        const { user: me } = await api.me();
        setUser(me);
        const { users } = await api.users();
        setAllUsers(users);
      } catch {
        setUser(null);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  useEffect(() => {
    const onPop = () => setView(viewFromUrl());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function navigate(next: View) {
    const path = next.kind === 'editor' ? `/docs/${next.docId}` : '/';
    window.history.pushState({}, '', path);
    setView(next);
  }

  async function handleLoggedIn(loggedInUser: User) {
    setUser(loggedInUser);
    notify(`Welcome back, ${loggedInUser.name.split(' ')[0]}.`);
    try {
      const { users } = await api.users();
      setAllUsers(users);
    } catch { /* dashboard still works; share picker falls back to owner only */ }
    navigate({ kind: 'dashboard' });
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setAllUsers([]);
    navigate({ kind: 'dashboard' });
  }

  if (booting) {
    return <div className="login-shell"><p><span className="spinner dark" /> Loading Ajaia Docs…</p></div>;
  }

  if (!user) {
    return (
      <>
        <Login onLoggedIn={(u) => void handleLoggedIn(u)} />
        {toast && <div className={`toast${toast.isError ? ' error' : ''}`} role="status">{toast.message}</div>}
      </>
    );
  }

  return (
    <>
      {view.kind === 'dashboard' ? (
        <Dashboard
          user={user}
          onOpen={(docId) => navigate({ kind: 'editor', docId })}
          onLogout={() => void handleLogout()}
          notify={notify}
        />
      ) : (
        <Editor
          docId={view.docId}
          currentUser={user}
          allUsers={allUsers}
          onBack={() => navigate({ kind: 'dashboard' })}
          notify={notify}
        />
      )}
      {toast && <div className={`toast${toast.isError ? ' error' : ''}`} role="status">{toast.message}</div>}
    </>
  );
}
