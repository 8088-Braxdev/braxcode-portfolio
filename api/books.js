/* GET /books — server-rendered list of published books. */

'use strict';

const { listPublishedBooks } = require('./_lib/supabase');
const { renderBooksIndex, renderBooksError } = require('./_lib/views');

const CACHE_CONTROL = 'public, s-maxage=300, stale-while-revalidate=3600';

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  try {
    const books = await listPublishedBooks();
    res.setHeader('Cache-Control', CACHE_CONTROL);
    res.status(200);
    if (req.method === 'HEAD') return res.end();
    return res.send(renderBooksIndex(books));
  } catch (error) {
    console.error('Books index failed', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(500);
    if (req.method === 'HEAD') return res.end();
    return res.send(renderBooksError());
  }
};
