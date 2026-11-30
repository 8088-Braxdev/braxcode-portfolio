/* GET /sitemap-books.xml — sitemap for the public book pages. */

'use strict';

const { listPublishedBooks } = require('./_lib/supabase');
const { escapeHtml } = require('./_lib/html');

const SITE_URL = 'https://braxcode.com';
const CACHE_CONTROL = 'public, s-maxage=300, stale-while-revalidate=3600';

function lastmod(value) {
  if (typeof value !== 'string' || !value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function urlEntry(loc, updatedAt) {
  const modified = lastmod(updatedAt);
  return `  <url>
    <loc>${escapeHtml(loc)}</loc>${modified ? `\n    <lastmod>${modified}</lastmod>` : ''}
  </url>`;
}

function renderSitemap(books) {
  const latest = books
    .map((book) => lastmod(book.updatedAt))
    .filter(Boolean)
    .sort()
    .pop();

  const entries = [urlEntry(`${SITE_URL}/books`, latest ? `${latest}T00:00:00Z` : '')].concat(
    books.map((book) => urlEntry(`${SITE_URL}/books/${encodeURIComponent(book.slug)}`, book.updatedAt))
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');

  try {
    const books = await listPublishedBooks();
    res.setHeader('Cache-Control', CACHE_CONTROL);
    res.status(200);
    if (req.method === 'HEAD') return res.end();
    return res.send(renderSitemap(books));
  } catch (error) {
    console.error('Books sitemap failed', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(503);
    if (req.method === 'HEAD') return res.end();
    return res.send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n');
  }
};
