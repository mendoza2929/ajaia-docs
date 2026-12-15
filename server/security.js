import crypto from 'node:crypto';

/** Hash a password with scrypt. Format: "<saltHex>:<hashHex>". */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, expected] = stored.split(':');
  const actual = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expected, 'hex');
  return actual.length === expectedBuf.length && crypto.timingSafeEqual(actual, expectedBuf);
}

export function newToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'hr', 'a', 'span', 'div',
]);

/**
 * Allowlist HTML sanitizer. Editor content is produced by TipTap's schema and
 * uploads are converted server-side, but we never trust stored HTML blindly:
 * unknown tags are unwrapped, dangerous tags/attributes are dropped, and link
 * hrefs are restricted to http(s)/mailto. Images from .docx are dropped
 * (documented tradeoff — keeps payloads small and avoids data-URI bloat).
 */
export function sanitizeHtml(html) {
  if (typeof html !== 'string') return '';
  let out = html.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|img|video|audio|link|meta)[^>]*>([\s\S]*?)<\/\1\s*>/gi, '');
  out = out.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|img|video|audio|link|meta)[^>]*>/gi, '');
  out = out.replace(/<!--[\s\S]*?-->/g, '');
  out = out.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)(\/?)>/g, (m, slash, tagRaw, attrs, selfClose) => {
    const tag = tagRaw.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (slash) return `</${tag}>`;
    let cleanAttrs = '';
    if (tag === 'a') {
      const hrefMatch = attrs.match(/href\s*=\s*"([^"]*)"|href\s*=\s*'([^']*)'/i);
      const href = (hrefMatch?.[1] ?? hrefMatch?.[2] ?? '').trim();
      if (/^(https?:\/\/|mailto:)/i.test(href)) {
        cleanAttrs = ` href="${href.replace(/"/g, '&quot;')}" target="_blank" rel="noreferrer noopener"`;
      }
    }
    return `<${tag}${cleanAttrs}${selfClose ? ' /' : ''}>`;
  });
  // Drop any leftover event handlers / javascript: URLs in surviving markup.
  out = out.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/href\s*=\s*"(javascript:[^"]*)"/gi, 'href="#"');
  return out;
}

export function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
