import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { api, type Doc, type User } from './api';
import { Avatar, downloadFile } from './components';
import ShareDialog from './ShareDialog';

interface Props {
  docId: string;
  currentUser: User;
  allUsers: User[];
  onBack: () => void;
  notify: (message: string, isError?: boolean) => void;
}

type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';

export default function Editor({ docId, currentUser, allUsers, onBack, notify }: Props) {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [savedAt, setSavedAt] = useState<string>('');
  const [showShare, setShowShare] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [, forceRender] = useReducer((x: number) => x + 1, 0);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);
  const docRef = useRef<Doc | null>(null);
  docRef.current = doc;

  const readOnly = doc?.myRole === 'viewer';
  const isOwner = doc?.myRole === 'owner';
  const scheduleSaveRef = useRef<(() => void) | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
    ],
    editable: true,
    onUpdate: () => { scheduleSaveRef.current?.(); },
    onTransaction: () => forceRender(),
  });

  const persistNow = useCallback(async () => {
    const current = docRef.current;
    if (!current || current.myRole === 'viewer' || !editor) return;
    setStatus('saving');
    try {
      const updated = await api.updateDocument(current.id, {
        title: title.trim() || current.title,
        contentHtml: editor.getHTML(),
      });
      dirtyRef.current = false;
      setDoc(updated);
      setStatus('saved');
      setSavedAt(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    } catch (err) {
      setStatus('error');
      notify(err instanceof Error ? err.message : 'Autosave failed — your latest changes may not be saved.', true);
    }
  }, [editor, title, notify]);

  // Debounced autosave: fires ~1s after the last edit.
  const scheduleSave = useCallback(() => {
    if (readOnly) return;
    dirtyRef.current = true;
    setStatus('unsaved');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void persistNow(); }, 1000);
  }, [persistNow, readOnly]);
  scheduleSaveRef.current = scheduleSave;

  // Load document, then seed the editor with its saved HTML.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loaded = await api.getDocument(docId);
        if (cancelled) return;
        setDoc(loaded);
        setTitle(loaded.title);
        editor?.commands.setContent(loaded.contentHtml || '<p></p>');
        editor?.setEditable(loaded.myRole !== 'viewer');
        setStatus('saved');
        setSavedAt(new Date(loaded.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not open this document.');
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  // Flush a pending autosave when leaving the editor.
  async function handleBack() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (dirtyRef.current && doc && doc.myRole !== 'viewer' && editor) {
      try { await persistNow(); } catch { /* surfaced via status/toast */ }
    }
    onBack();
  }

  async function handleExport() {
    if (!editor) return;
    try {
      const md = await api.exportMarkdown(editor.getHTML());
      const filename = `${(title.trim() || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'document'}.md`;
      downloadFile(filename, md, 'text/markdown');
      notify('Exported as Markdown.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed.', true);
    }
  }

  if (loadError) {
    return (
      <div>
        <header className="topbar">
          <button className="btn secondary small" onClick={onBack}>← All documents</button>
          <span className="brand">Ajaia Docs</span>
        </header>
        <main className="shell">
          <div className="empty-state">
            <strong>Couldn’t open this document</strong>
            {loadError}
            <div style={{ marginTop: 16 }}>
              <button className="btn" onClick={onBack}>Back to documents</button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!doc || !editor) {
    return <div className="login-shell"><p><span className="spinner dark" /> Opening document…</p></div>;
  }

  const statusText =
    status === 'saving' ? 'Saving…'
    : status === 'unsaved' ? 'Unsaved changes'
    : status === 'error' ? 'Save failed'
    : savedAt ? `Saved ${savedAt}`
    : 'Saved';

  const wordCount = editor.state.doc.textContent.trim()
    ? editor.state.doc.textContent.trim().split(/\s+/).length
    : 0;

  const chain = () => editor.chain().focus();
  const toolBtn = (active: boolean, label: ReactNode, onClick: () => void, titleText: string, disabled = false) => (
    <button
      type="button"
      className={`tool-btn${active ? ' active' : ''}`}
      onClick={onClick}
      title={titleText}
      aria-label={titleText}
      aria-pressed={active}
      disabled={disabled || readOnly}
    >
      {label}
    </button>
  );

  return (
    <div>
      <header className="topbar editor-topbar">
        <button className="btn secondary small" onClick={() => void handleBack()}>← All documents</button>
        <input
          className="doc-title-input"
          value={title}
          disabled={readOnly}
          onChange={(e) => { setTitle(e.target.value); scheduleSave(); }}
          onBlur={() => { if (dirtyRef.current) void persistNow(); }}
          aria-label="Document title"
          maxLength={200}
        />
        <span className={`save-status ${status === 'saving' ? 'saving' : status === 'error' ? 'error' : ''}`} role="status">
          {statusText}
        </span>
        <span className="spacer" />
        <span style={{ display: 'flex' }}>
          <Avatar user={doc.owner} small />
          {doc.shares.map((s) => (
            <span key={s.user.id} style={{ marginLeft: -8 }}><Avatar user={s.user} small /></span>
          ))}
        </span>
        <span className={`badge ${doc.myRole}`}>{doc.myRole === 'owner' ? 'Owner' : doc.myRole}</span>
        <button className="btn secondary small" onClick={() => void handleExport()}>Export .md</button>
        {isOwner && (
          <button className="btn small" onClick={() => setShowShare(true)}>Share</button>
        )}
      </header>

      {readOnly && (
        <div className="viewer-banner">
          You have <strong>viewer</strong> access to this document (owned by {doc.owner.name}).
          Viewing is read-only — ask the owner for editor access to make changes.
        </div>
      )}

      {!readOnly && (
        <div className="toolbar" role="toolbar" aria-label="Formatting">
          {toolBtn(false, '↩', () => chain().undo().run(), 'Undo', !editor.can().undo())}
          {toolBtn(false, '↪', () => chain().redo().run(), 'Redo', !editor.can().redo())}
          <span className="tool-sep" />
          {toolBtn(editor.isActive('bold'), <strong>B</strong>, () => chain().toggleBold().run(), 'Bold')}
          {toolBtn(editor.isActive('italic'), <em>I</em>, () => chain().toggleItalic().run(), 'Italic')}
          {toolBtn(editor.isActive('underline'), <u>U</u>, () => chain().toggleUnderline().run(), 'Underline')}
          {toolBtn(editor.isActive('strike'), <s>S</s>, () => chain().toggleStrike().run(), 'Strikethrough')}
          <span className="tool-sep" />
          {toolBtn(editor.isActive('heading', { level: 1 }), 'H1', () => chain().toggleHeading({ level: 1 }).run(), 'Heading 1')}
          {toolBtn(editor.isActive('heading', { level: 2 }), 'H2', () => chain().toggleHeading({ level: 2 }).run(), 'Heading 2')}
          {toolBtn(editor.isActive('heading', { level: 3 }), 'H3', () => chain().toggleHeading({ level: 3 }).run(), 'Heading 3')}
          {toolBtn(editor.isActive('paragraph'), '¶', () => chain().setParagraph().run(), 'Normal text')}
          <span className="tool-sep" />
          {toolBtn(editor.isActive('bulletList'), '•≡', () => chain().toggleBulletList().run(), 'Bulleted list')}
          {toolBtn(editor.isActive('orderedList'), '1≡', () => chain().toggleOrderedList().run(), 'Numbered list')}
          <span className="tool-sep" />
          {toolBtn(false, 'Clear', () => chain().unsetAllMarks().clearNodes().run(), 'Clear formatting')}
        </div>
      )}

      <div className="page-wrap">
        <div style={{ width: 'min(820px, 100%)' }}>
          <div className="page">
            <EditorContent editor={editor} className="prose" />
          </div>
          <p className="hint" style={{ textAlign: 'right', marginTop: 10 }}>
            {wordCount} {wordCount === 1 ? 'word' : 'words'}
            {readOnly ? ' · Read-only' : ' · Autosaves as you type'}
          </p>
        </div>
      </div>

      {showShare && isOwner && (
        <ShareDialog
          doc={doc}
          allUsers={allUsers}
          currentUser={currentUser}
          onClose={() => setShowShare(false)}
          onUpdated={(updated) => setDoc(updated)}
          notify={notify}
        />
      )}
    </div>
  );
}
