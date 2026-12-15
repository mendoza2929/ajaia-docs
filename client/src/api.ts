export interface User {
  id: string;
  name: string;
  email: string;
  color: string;
}

export interface Share {
  user: User;
  role: 'viewer' | 'editor';
}

export interface Doc {
  id: string;
  title: string;
  contentHtml: string;
  createdAt: string;
  updatedAt: string;
  owner: User;
  myRole: 'owner' | 'editor' | 'viewer';
  shares: Share[];
}

const TOKEN_KEY = 'ajaia_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(path, {
    ...init,
    headers: {
      ...(init.body && typeof init.body === 'string' ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const message = (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export const api = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const body = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    });
    setToken(body.token);
    return body;
  },
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }).catch(() => undefined).finally(() => setToken(null)),
  me: () => request<{ user: User }>('/api/auth/me'),
  users: () => request<{ users: User[] }>('/api/users'),
  documents: () => request<{ owned: Doc[]; shared: Doc[] }>('/api/documents'),
  createDocument: (title = 'Untitled document') =>
    request<Doc>('/api/documents', { method: 'POST', body: JSON.stringify({ title }) }),
  getDocument: (id: string) => request<Doc>(`/api/documents/${id}`),
  updateDocument: (id: string, patch: { title?: string; contentHtml?: string }) =>
    request<Doc>(`/api/documents/${id}`, { method: 'PUT', body: JSON.stringify(patch) }),
  deleteDocument: (id: string) => request<{ ok: boolean }>(`/api/documents/${id}`, { method: 'DELETE' }),
  share: (id: string, userId: string, role: 'viewer' | 'editor') =>
    request<Doc>(`/api/documents/${id}/shares`, { method: 'POST', body: JSON.stringify({ userId, role }) }),
  setShareRole: (id: string, userId: string, role: 'viewer' | 'editor') =>
    request<Doc>(`/api/documents/${id}/shares/${userId}`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  removeShare: (id: string, userId: string) =>
    request<Doc>(`/api/documents/${id}/shares/${userId}`, { method: 'DELETE' }),
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<Doc>('/api/uploads', { method: 'POST', body: form });
  },
  async exportMarkdown(contentHtml: string): Promise<string> {
    const token = getToken();
    const res = await fetch('/api/export/markdown', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ contentHtml }),
    });
    if (!res.ok) throw new ApiError(res.status, 'Export failed. Please try again.');
    return res.text();
  },
};

export { ApiError };
