/* GET /books/:slug — server-rendered page for one published book. */

'use strict';

const { findPublishedBook, listPublishedChapters } = require('./_lib/supabase');
const { renderBookPage, renderNotFound, renderBooksError } = require('./_lib/views');

const CACHE_CONTROL = 'public, s-maxage=300, stale-while-revalidate=3600';
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,119}$/i;

function readSlug(req) {
  const value = req.query && req.query.slug;
  if (Array.isArray(value)) return value[0] || '';
  return typeof value === 'string' ? value : '';
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  const slug = readSlug(req);

  if (!SLUG_PATTERN.test(slug)) {
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.status(404);
    if (req.method === 'HEAD') return res.end();
    return res.send(renderNotFound());
  }

  try {
    const book = await findPublishedBook(slug);

    if (!book) {
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      res.status(404);
      if (req.method === 'HEAD') return res.end();
      return res.send(renderNotFound());
    }

    const chapters = await listPublishedChapters(book.id);

    res.setHeader('Cache-Control', CACHE_CONTROL);
    res.status(200);
    if (req.method === 'HEAD') return res.end();
    return res.send(renderBookPage(book, chapters));
  } catch (error) {
    console.error('Book page failed', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(500);
    if (req.method === 'HEAD') return res.end();
    return res.send(renderBooksError());
  }
};
