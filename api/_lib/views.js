/* HTML builders for the book pages. All database text is escaped here. */

'use strict';

const { escapeHtml, escapeJson, publicAssetUrl } = require('./html');
const { SITE_URL, SITE_NAME, LOGO_URL, renderPage } = require('./layout');

const BOOKS_URL = `${SITE_URL}/books`;
const INDEX_DESCRIPTION =
  'Published books by Braxton Bruzzzy and BraxCode Digitals Foundation — covers, genres and chapter lists.';

function plainText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function shorten(value, maxLength) {
  const text = plainText(value);
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : cut.length).replace(/[.,;:!?-]+$/, '')}…`;
}

function bookPath(book) {
  return `/books/${encodeURIComponent(book.slug)}`;
}

function bookUrl(book) {
  return `${SITE_URL}${bookPath(book)}`;
}

function isAdultRating(ageRating) {
  return /(^|\D)18(\D|$)/.test(plainText(ageRating));
}

function metaLine(book) {
  const parts = [];
  if (plainText(book.genre)) parts.push(escapeHtml(plainText(book.genre)));
  if (plainText(book.ageRating)) {
    parts.push(`<span class="book-age">${escapeHtml(plainText(book.ageRating))}</span>`);
  }
  if (parts.length === 0) return '';
  return `<p class="book-meta">${parts.join(' · ')}</p>`;
}

function coverMarkup(book, options) {
  const opts = options || {};
  const coverUrl = publicAssetUrl(book.coverUrl);
  if (coverUrl) {
    return `<div class="book-cover book-cover-media">
          <img class="book-cover-img" src="${escapeHtml(coverUrl)}" alt="Cover of ${escapeHtml(book.title)}"
            loading="${opts.eager ? 'eager' : 'lazy'}" decoding="async" />
        </div>`;
  }
  const series = plainText(book.series);
  const genre = plainText(book.genre);
  return `<div class="book-cover" aria-hidden="true">
          ${genre ? `<span class="book-cover-genre">${escapeHtml(genre)}</span>` : ''}
          <span class="book-cover-title">${escapeHtml(book.title)}</span>
          ${series ? `<span class="book-cover-sub">${escapeHtml(series)}</span>` : ''}
        </div>`;
}

function adultNotice(book) {
  if (!isAdultRating(book.ageRating)) return '';
  return `<p class="book-notice" role="note"><strong>18+ content notice.</strong> This book is intended for adult readers.</p>`;
}

function bookCard(book) {
  const url = bookPath(book);
  const subtitle = plainText(book.subtitle);
  const blurb = shorten(book.blurb, 180);
  return `<li class="book-card">
        ${coverMarkup(book)}
        <div class="book-body">
          <h2 class="book-title"><a href="${escapeHtml(url)}">${escapeHtml(book.title)}</a></h2>
          ${subtitle ? `<p class="book-subtitle">${escapeHtml(subtitle)}</p>` : ''}
          ${metaLine(book)}
          ${blurb ? `<p class="book-blurb">${escapeHtml(blurb)}</p>` : ''}
          <a class="btn btn-ghost book-btn" href="${escapeHtml(url)}">View book</a>
        </div>
      </li>`;
}

function indexJsonLd(books, canonical) {
  const items = books.map((book, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    url: bookUrl(book),
    name: plainText(book.title)
  }));

  return escapeJson({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#page`,
        url: canonical,
        name: `Books — ${SITE_NAME}`,
        description: INDEX_DESCRIPTION,
        isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME },
        mainEntity: { '@id': `${canonical}#books` }
      },
      {
        '@type': 'ItemList',
        '@id': `${canonical}#books`,
        numberOfItems: items.length,
        itemListOrder: 'https://schema.org/ItemListOrderAscending',
        itemListElement: items
      }
    ]
  });
}

function renderBooksIndex(books) {
  const firstCover = books.map((book) => publicAssetUrl(book.coverUrl)).find(Boolean);
  const list =
    books.length > 0
      ? `<ul class="book-grid">
      ${books.map(bookCard).join('\n      ')}
    </ul>`
      : `<p class="book-empty">No books have been published yet. Check back soon.</p>`;

  const body = `    <section class="section" aria-labelledby="books-page-title">
      <div class="wrap">
        <div class="book-page-head">
          <p class="section-eyebrow">Library</p>
          <h1 id="books-page-title">Books</h1>
          <p class="book-intro">${escapeHtml(INDEX_DESCRIPTION)}</p>
        </div>
        ${list}
      </div>
    </section>`;

  return renderPage({
    title: `Books — ${SITE_NAME}`,
    description: INDEX_DESCRIPTION,
    canonical: BOOKS_URL,
    ogType: 'website',
    ogImage: firstCover || LOGO_URL,
    imageAlt: firstCover ? `Cover of ${plainText(books[0].title)}` : `${SITE_NAME} logo`,
    jsonLd: indexJsonLd(books, BOOKS_URL),
    currentPage: 'books',
    body
  });
}

function breadcrumbJsonLd(book, canonical) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonical}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Books', item: BOOKS_URL },
      { '@type': 'ListItem', position: 3, name: plainText(book.title), item: canonical }
    ]
  };
}

function chapterList(chapters) {
  if (chapters.length === 0) {
    return `<p class="book-empty">No chapters have been published yet.</p>`;
  }
  return `<ol class="chapter-list">
        ${chapters
          .map(
            (chapter) => `<li class="chapter-item">
          <span class="chapter-num" aria-hidden="true">${escapeHtml(String(chapter.number))}</span>
          <div class="chapter-body">
            <h3>${escapeHtml(chapter.title)}</h3>
            ${plainText(chapter.summary) ? `<p>${escapeHtml(plainText(chapter.summary))}</p>` : ''}
          </div>
        </li>`
          )
          .join('\n        ')}
      </ol>`;
}

function renderBookPage(book, chapters) {
  const canonical = bookUrl(book);
  const title = plainText(book.title);
  const blurb = plainText(book.blurb);
  const subtitle = plainText(book.subtitle);
  const series = plainText(book.series);
  const coverUrl = publicAssetUrl(book.coverUrl);
  const description = shorten(blurb, 160) || `${title} by Braxton Bruzzzy, published by ${SITE_NAME}.`;

  const jsonLd = escapeJson({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Book',
        '@id': `${canonical}#book`,
        name: title,
        description: blurb,
        genre: plainText(book.genre) || undefined,
        image: coverUrl || undefined,
        url: canonical,
        author: { '@id': `${SITE_URL}/braxton#person` },
        publisher: { '@id': `${SITE_URL}/#organization` }
      },
      breadcrumbJsonLd(book, canonical)
    ]
  });

  const body = `    <section class="section" aria-labelledby="book-title">
      <div class="wrap">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li><a href="/">Home</a></li>
            <li><a href="/books">Books</a></li>
            <li aria-current="page">${escapeHtml(title)}</li>
          </ol>
        </nav>

        <article class="book-detail">
          <div class="book-detail-cover">
            ${coverMarkup(book, { eager: true })}
          </div>
          <div class="book-detail-body">
            ${series ? `<p class="book-series">${escapeHtml(series)}</p>` : ''}
            <h1 id="book-title">${escapeHtml(title)}</h1>
            ${subtitle ? `<p class="book-subtitle">${escapeHtml(subtitle)}</p>` : ''}
            ${metaLine(book)}
            ${adultNotice(book)}
            ${blurb ? `<p class="book-blurb">${escapeHtml(blurb)}</p>` : ''}
          </div>
        </article>

        <section class="book-chapters" aria-labelledby="chapters-title">
          <h2 id="chapters-title">Chapters</h2>
          ${chapterList(chapters)}
        </section>
      </div>
    </section>`;

  return renderPage({
    title: `${title} — Books — ${SITE_NAME}`,
    description,
    canonical,
    ogType: 'book',
    ogImage: coverUrl || LOGO_URL,
    imageAlt: coverUrl ? `Cover of ${title}` : `${SITE_NAME} logo`,
    jsonLd,
    currentPage: 'books',
    body
  });
}

function renderNotFound() {
  const body = `    <section class="section" aria-labelledby="not-found-title">
      <div class="wrap">
        <div class="book-page-head">
          <p class="section-eyebrow">404</p>
          <h1 id="not-found-title">Book not found</h1>
          <p class="book-intro">We could not find that book. It may not be published, or the link may be wrong.</p>
        </div>
        <p class="book-actions">
          <a class="btn btn-primary" href="/books">See all books</a>
          <a class="btn btn-ghost" href="/">Back to BraxCode</a>
        </p>
      </div>
    </section>`;

  return renderPage({
    title: `Book not found — ${SITE_NAME}`,
    description: 'That book could not be found on braxcode.com.',
    canonical: `${SITE_URL}/books`,
    ogType: 'website',
    noindex: true,
    currentPage: 'books',
    body
  });
}

function renderBooksError() {
  const body = `    <section class="section" aria-labelledby="books-error-title">
      <div class="wrap">
        <div class="book-page-head">
          <p class="section-eyebrow">Books</p>
          <h1 id="books-error-title">Books are unavailable right now</h1>
          <p class="book-intro">The library could not be loaded. Please try again in a moment.</p>
        </div>
        <p class="book-actions">
          <a class="btn btn-primary" href="/">Back to BraxCode</a>
        </p>
      </div>
    </section>`;

  return renderPage({
    title: `Books unavailable — ${SITE_NAME}`,
    description: 'The books library could not be loaded.',
    canonical: BOOKS_URL,
    noindex: true,
    currentPage: 'books',
    body
  });
}

module.exports = {
  renderBooksIndex,
  renderBookPage,
  renderNotFound,
  renderBooksError
};
