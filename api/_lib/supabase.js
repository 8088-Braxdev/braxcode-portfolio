/* Supabase reads for the public book pages.
   Anon key only — RLS already limits rows to status = 'published'. */

'use strict';

const SUPABASE_TIMEOUT_MS = 8000;

/* Columns that exist in supabase/books.sql. Nothing else is selected. */
const BOOK_COLUMNS = 'id,slug,title,subtitle,series,genre,blurb,cover_url,file_url,age_rating,sort_order,updated_at';
const CHAPTER_COLUMNS = 'id,number,title,summary,sort_order,file_url';

function getConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_ANON_KEY || '';
  if (!url || !key) return null;
  return { url, key };
}

async function restGet(query) {
  const config = getConfig();
  if (!config) throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUPABASE_TIMEOUT_MS);

  try {
    const response = await fetch(`${config.url}/rest/v1/${query}`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${config.key}`,
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Supabase request failed (${response.status}) ${detail.slice(0, 200)}`);
    }

    const rows = await response.json();
    return Array.isArray(rows) ? rows : [];
  } finally {
    clearTimeout(timer);
  }
}

function text(value) {
  return typeof value === 'string' ? value : '';
}

function mapBook(row) {
  return {
    id: text(row.id),
    slug: text(row.slug),
    title: text(row.title),
    subtitle: text(row.subtitle),
    series: text(row.series),
    genre: text(row.genre),
    blurb: text(row.blurb),
    coverUrl: text(row.cover_url),
    fileUrl: text(row.file_url),
    ageRating: text(row.age_rating),
    sortOrder: Number(row.sort_order) || 0,
    updatedAt: text(row.updated_at),
    chapterCount: 0
  };
}

function mapChapter(row) {
  const number = Number(row.number);
  return {
    id: text(row.id),
    number: Number.isFinite(number) ? number : 0,
    title: text(row.title),
    summary: text(row.summary),
    sortOrder: Number(row.sort_order) || 0,
    fileUrl: text(row.file_url)
  };
}

async function listPublishedBooks() {
  const rows = await restGet(
    `books?select=${BOOK_COLUMNS}&status=eq.published&order=sort_order.asc,title.asc`
  );
  const books = rows.map(mapBook);
  if (books.length === 0) return books;

  const ids = books.map((book) => encodeURIComponent(book.id)).join(',');
  const chapterRows = await restGet(
    `chapters?select=book_id&book_id=in.(${ids})&status=eq.published&limit=1000`
  );
  const counts = new Map();
  chapterRows.forEach((row) => {
    const id = text(row.book_id);
    counts.set(id, (counts.get(id) || 0) + 1);
  });
  books.forEach((book) => {
    book.chapterCount = counts.get(book.id) || 0;
  });
  return books;
}

async function findPublishedBook(slug) {
  const rows = await restGet(
    `books?select=${BOOK_COLUMNS}&slug=eq.${encodeURIComponent(slug)}&status=eq.published&limit=1`
  );
  return rows.length > 0 ? mapBook(rows[0]) : null;
}

async function listPublishedChapters(bookId) {
  const rows = await restGet(
    `chapters?select=${CHAPTER_COLUMNS}&book_id=eq.${encodeURIComponent(bookId)}&status=eq.published&order=number.asc,sort_order.asc`
  );
  return rows.map(mapChapter);
}

module.exports = {
  listPublishedBooks,
  findPublishedBook,
  listPublishedChapters
};
