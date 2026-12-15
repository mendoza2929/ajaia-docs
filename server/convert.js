import { escapeHtml, sanitizeHtml } from './security.js';

/** Plain text -> simple HTML paragraphs (blank line = new paragraph). */
export function txtToHtml(text) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 0) return '<p></p>';
  return blocks.map((b) => `<p>${escapeHtml(b).replace(/\n/g, '<br>')}</p>`).join('');
}

function inlineMd(escaped) {
  return escaped
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/(?<!\w)_([^_]+)_(?!\w)/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>');
}

/**
 * Minimal, predictable Markdown -> HTML for import. Supports headings,
 * paragraphs, bullet/numbered lists, blockquotes, hr, and inline
 * bold/italic/strike/code. Deliberately not a full CommonMark engine —
 * stated in the README so reviewers know the fidelity boundary.
 */
export function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let list = null; // 'ul' | 'ol' | null
  let para = [];
  const flushPara = () => {
    if (para.length) { out.push(`<p>${inlineMd(escapeHtml(para.join(' ')))}</p>`); para = []; }
  };
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };

  for (const raw of lines) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const bullet = line.match(/^[-*+]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (!line) { flushPara(); closeList(); continue; }
    if (heading) {
      flushPara(); closeList();
      const level = Math.min(heading[1].length, 6);
      out.push(`<h${level}>${inlineMd(escapeHtml(heading[2]))}</h${level}>`);
    } else if (bullet || numbered) {
      flushPara();
      const kind = bullet ? 'ul' : 'ol';
      if (list !== kind) { closeList(); out.push(`<${kind}>`); list = kind; }
      out.push(`<li>${inlineMd(escapeHtml((bullet || numbered)[1]))}</li>`);
    } else if (/^---+$/.test(line)) {
      flushPara(); closeList(); out.push('<hr>');
    } else if (line.startsWith('> ')) {
      flushPara(); closeList();
      out.push(`<blockquote><p>${inlineMd(escapeHtml(line.slice(2)))}</p></blockquote>`);
    } else {
      closeList();
      para.push(line);
    }
  }
  flushPara(); closeList();
  return sanitizeHtml(out.join('') || '<p></p>');
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}

/**
 * HTML (TipTap output) -> Markdown for export. Handles the schema the editor
 * can produce: paragraphs, headings, lists, bold/italic/strike/underline
 * (rendered as plain text — Markdown has no underline), code, quotes, hr, links.
 */
export function htmlToMd(html) {
  let s = (html || '').replace(/\r\n/g, '\n');
  // Block elements become lines with markers, then inline rules run per line.
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/p>\s*/gi, '\n\n');
  s = s.replace(/<p[^>]*>/gi, '');
  s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, inner) => `\n${'#'.repeat(Number(lvl))} ${inner}\n`);
  s = s.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => `\n> ${inner.replace(/<\/?p[^>]*>/gi, '').trim()}\n`);
  s = s.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_, inner) => `\n\`\`\`\n${decodeEntities(inner.replace(/<[^>]+>/g, ''))}\n\`\`\`\n`);
  s = s.replace(/<hr\s*\/?>/gi, '\n---\n');
  s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `- ${inner.trim()}\n`);
  s = s.replace(/<\/?(ul|ol)[^>]*>/gi, '\n');
  s = s.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => `[${inner}](${href})`);
  s = s.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
  s = s.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');
  s = s.replace(/<s[^>]*>([\s\S]*?)<\/s>/gi, '~~$1~~');
  s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  return s.replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
