/* Shared escaping / URL helpers for the server-rendered book pages.
   Every database value goes through escapeHtml before it reaches markup. */

'use strict';

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

/* Safe to drop inside <script type="application/ld+json">: no raw <, >, &
   and no line separators, so no "</script>" break-out is possible. */
function escapeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/* Private storage must never be linked from a public page. */
const PRIVATE_BUCKET = /(^|\/)book-files(\/|$)/i;

/* Returns an absolute http(s) URL, or '' when the value is missing,
   malformed or points into the private book-files bucket. */
function publicAssetUrl(value) {
  if (typeof value !== 'string') return '';
  const raw = value.trim();
  if (!raw) return '';
  if (PRIVATE_BUCKET.test(raw)) return '';
  try {
    const url = new URL(raw, 'https://braxcode.com');
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (PRIVATE_BUCKET.test(url.pathname)) return '';
    return url.href;
  } catch (error) {
    return '';
  }
}

/* "EVIL THOUGHTS — Chapter 2" -> "evil-thoughts-chapter-2" */
function slugifyFilename(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'book';
}

/* Supabase Storage turns ?download=<name> into a Content-Disposition
   attachment response, which forces a real download in the browser. */
function downloadUrl(value, baseName) {
  const safe = publicAssetUrl(value);
  if (!safe) return '';
  try {
    const url = new URL(safe);
    url.searchParams.set('download', `${slugifyFilename(baseName)}.pdf`);
    return url.href;
  } catch (error) {
    return '';
  }
}

module.exports = {
  escapeHtml,
  escapeJson,
  publicAssetUrl,
  downloadUrl
};
