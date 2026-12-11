/* HTML builders for the book pages. All database text is escaped here. */

'use strict';

const { escapeHtml, escapeJson, publicAssetUrl, downloadUrl } = require('./html');
const { SITE_URL, SITE_NAME, LOGO_URL, renderPage } = require('./layout');

const AUTHOR_URL = '/braxton';
const AUTHOR_NAME = 'Braxton Bruzzzy';
const BOOKS_URL = `${SITE_URL}/books`;
const INDEX_TITLE = 'Books by Braxton Bruzzzy';
const INDEX_DESCRIPTION =
  'Published books by Braxton Bruzzzy and BraxCode Digitals Foundation — covers, series, chapter lists, read and download links.';
const INDEX_INTRO =
  'My books, all in one place. Each one has its cover, its series and the full chapter list, so you can read online or download the file.';

const ICON_READ = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 6.6C10.4 5.1 8.3 4.3 4.2 4.4v13.9c4.1-.1 6.2.6 7.8 2.1 1.6-1.5 3.7-2.2 7.8-2.1V4.4c-4.1-.1-6.2.7-7.8 2.2Z" /><path d="M12 6.6v13.8" /></svg>`;
const ICON_DOWNLOAD = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4.2v10.4" /><path d="m7.6 10.2 4.4 4.4 4.4-4.4" /><path d="M5.2 19.8h13.6" /></svg>`;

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

function chapterCountLabel(count) {
  const total = Number(count) || 0;
  if (total === 0) return 'No chapters yet';
  return total === 1 ? '1 chapter' : `${total} chapters`;
}

function chapterNumber(chapter, index) {
  return chapter.number > 0 ? chapter.number : index + 1;
}

function genreChips(book) {
  return plainText(book.genre)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((genre) => `<li class="book-chip">${escapeHtml(genre)}</li>`)
    .join('');
}

/* Cover image, or a typographic cover built from the book's own title. */
function coverMarkup(book, options) {
  const opts = options || {};
  const coverUrl = publicAssetUrl(book.coverUrl);
  const badge =
    opts.badge && isAdultRating(book.ageRating)
      ? '<span class="book-badge book-cover-badge">18+</span>'
      : '';

  if (coverUrl) {
    const alt = opts.decorative ? '' : `Cover of ${plainText(book.title)}`;
    const priority = opts.eager ? ' fetchpriority="high"' : '';
    return `<div class="book-cover book-cover--media">
          <img class="book-cover-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(alt)}"
            width="400" height="600" loading="${opts.eager ? 'eager' : 'lazy'}"${priority} decoding="async" />
          ${badge}
        </div>`;
  }

  const title = plainText(book.title);
  const series = plainText(book.series);
  const genre = plainText(book.genre);
  return `<div class="book-cover" aria-hidden="true">
          ${badge}
          ${genre ? `<span class="book-cover-genre">${escapeHtml(genre)}</span>` : ''}
          <span class="book-cover-rule"></span>
          <span class="book-cover-title">${escapeHtml(title)}</span>
          ${series ? `<span class="book-cover-sub">${escapeHtml(series)}</span>` : ''}
        </div>`;
}

function cardBadge(book) {
  return isAdultRating(book.ageRating) ? '<span class="book-badge book-cover-badge">18+</span>' : '';
}

function bookCard(book) {
  const url = bookPath(book);
  const genre = plainText(book.genre);
  return `<li class="book-card">
        <a class="book-card-link" href="${escapeHtml(url)}">
          <span class="book-card-cover">
            ${coverMarkup(book, { decorative: true })}
            ${cardBadge(book)}
          </span>
          <span class="book-card-title">${escapeHtml(plainText(book.title))}</span>
          ${genre ? `<span class="book-card-genre">${escapeHtml(genre)}</span>` : ''}
        </a>
      </li>`;
}

function bookGrid(books) {
  return `<ul class="book-grid">
        ${books.map(bookCard).join('\n        ')}
      </ul>`;
}

function groupBooks(books) {
  const groups = [];
  const bySeries = new Map();
  const standalone = [];

  books.forEach((book) => {
    const series = plainText(book.series);
    if (!series) {
      standalone.push(book);
      return;
    }
    let group = bySeries.get(series);
    if (!group) {
      group = { series, books: [] };
      bySeries.set(series, group);
      groups.push(group);
    }
    group.books.push(book);
  });

  return { groups, standalone };
}

/* Series with two or more books get their own heading; one-off books share a grid. */
function libraryBlocks(books) {
  const { groups, standalone } = groupBooks(books);
  const blocks = [];
  const loose = [];

  groups.forEach((group) => {
    if (group.books.length > 1) blocks.push({ title: group.series, books: group.books });
    else loose.push(...group.books);
  });
  loose.push(...standalone);
  if (loose.length > 0) blocks.push({ title: blocks.length > 0 ? 'More books' : '', books: loose });

  return blocks;
}

function libraryMarkup(books) {
  return libraryBlocks(books)
    .map((block, index) => {
      if (!block.title) return bookGrid(block.books);
      const id = `series-${index + 1}`;
      return `<section class="book-series-block" aria-labelledby="${id}">
          <h3 class="series-heading" id="${id}">${escapeHtml(block.title)}</h3>
          ${bookGrid(block.books)}
        </section>`;
    })
    .join('\n      ');
}

function featureActions(book) {
  const url = bookPath(book);
  const fileUrl = publicAssetUrl(book.fileUrl);
  if (!fileUrl) {
    return `<a class="btn btn-primary" href="${escapeHtml(url)}">View details</a>`;
  }
  return `<a class="btn btn-primary" href="${escapeHtml(fileUrl)}" target="_blank"
            rel="noopener noreferrer">${ICON_READ}Read now</a>
          <a class="btn btn-ghost" href="${escapeHtml(url)}">View details</a>`;
}

function featureBlock(book) {
  const url = bookPath(book);
  const series = plainText(book.series);
  const blurb = shorten(book.blurb, 320);
  const adult = isAdultRating(book.ageRating);

  return `<article class="book-feature">
      <div class="book-feature-cover">
        ${coverMarkup(book, { eager: true, badge: false })}
      </div>
      <div class="book-feature-body">
        <p class="book-feature-kicker">Featured book</p>
        ${series ? `<p class="book-series">${escapeHtml(series)}</p>` : ''}
        <h2 class="book-feature-title"><a href="${escapeHtml(url)}">${escapeHtml(plainText(book.title))}</a></h2>
        <p class="book-byline">by ${escapeHtml(AUTHOR_NAME)}</p>
        <ul class="book-chips">
          ${genreChips(book)}
          ${adult ? '<li class="book-chip book-chip--age">18+</li>' : ''}
          <li class="book-chip book-chip--muted">${escapeHtml(chapterCountLabel(book.chapterCount))}</li>
        </ul>
        ${blurb ? `<p class="book-feature-blurb"><span class="clamp-4">${escapeHtml(blurb)}</span></p>` : ''}
        <div class="book-feature-actions">${featureActions(book)}</div>
      </div>
    </article>`;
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
        name: INDEX_TITLE,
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
  const coverBook = books.find((book) => publicAssetUrl(book.coverUrl));
  const firstCover = coverBook ? publicAssetUrl(coverBook.coverUrl) : '';
  const featured = books.length > 0 ? books[0] : null;
  const rest = books.slice(1);
  const totalLabel = books.length === 1 ? '1 title' : `${books.length} titles`;

  let library = `<p class="book-empty">No books have been published yet. Check back soon.</p>`;
  if (featured) {
    library = `${featureBlock(featured)}${
      rest.length > 0
        ? `

      <section class="book-all" aria-labelledby="all-books-title">
        <div class="book-all-head">
          <h2 id="all-books-title">All books</h2>
          <p class="book-all-count">${escapeHtml(totalLabel)}</p>
        </div>
        ${libraryMarkup(rest)}
      </section>`
        : ''
    }`;
  }

  const body = `    <section class="books-hero">
      <div class="wrap">
        <p class="section-eyebrow">Library</p>
        <h1 id="books-page-title">${escapeHtml(INDEX_TITLE)}</h1>
        <p class="books-intro">${escapeHtml(INDEX_INTRO)}</p>
        <p class="books-publisher">Published by ${escapeHtml(SITE_NAME)}</p>
      </div>
    </section>

    <section class="books-library" aria-labelledby="books-page-title">
      <div class="wrap">
        ${library}
      </div>
    </section>`;

  return renderPage({
    title: `${INDEX_TITLE} — ${SITE_NAME}`,
    description: INDEX_DESCRIPTION,
    canonical: BOOKS_URL,
    ogType: 'website',
    ogImage: firstCover || LOGO_URL,
    imageAlt: coverBook ? `Cover of ${plainText(coverBook.title)}` : `${SITE_NAME} logo`,
    jsonLd: indexJsonLd(books, BOOKS_URL),
    currentPage: 'books',
    bodyClass: 'books-shell',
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

function chapterParts(chapters, canonical) {
  return chapters.map((chapter, index) => {
    const number = chapterNumber(chapter, index);
    return {
      '@type': 'Chapter',
      name: plainText(chapter.title) || `Chapter ${number}`,
      position: index + 1,
      url: `${canonical}#chapter-${number}`
    };
  });
}

function bookActions(book) {
  const fileUrl = publicAssetUrl(book.fileUrl);
  if (!fileUrl) return '';
  const download = downloadUrl(fileUrl, book.title);
  return `<div class="book-actions">
            <a class="btn btn-primary" href="${escapeHtml(fileUrl)}" target="_blank"
              rel="noopener noreferrer">${ICON_READ}Read</a>${
                download
                  ? `
            <a class="btn btn-ghost" href="${escapeHtml(download)}" rel="noopener">${ICON_DOWNLOAD}Download</a>`
                  : ''
              }
          </div>`;
}

function stickyActions(book) {
  const fileUrl = publicAssetUrl(book.fileUrl);
  if (!fileUrl) return '';
  const download = downloadUrl(fileUrl, book.title);
  return `
    <div class="book-sticky-bar" role="group" aria-label="Read or download ${escapeHtml(plainText(book.title))}">
      <a class="btn btn-primary" href="${escapeHtml(fileUrl)}" target="_blank"
        rel="noopener noreferrer">${ICON_READ}Read</a>${
          download
            ? `
      <a class="btn btn-ghost" href="${escapeHtml(download)}" rel="noopener">${ICON_DOWNLOAD}Download</a>`
            : ''
        }
    </div>`;
}

function chapterActions(chapter, book, index) {
  const fileUrl = publicAssetUrl(chapter.fileUrl);
  const number = chapterNumber(chapter, index);
  const title = plainText(chapter.title) || `Chapter ${number}`;
  if (!fileUrl) {
    return `<p class="chapter-soon">Coming soon</p>`;
  }
  const download = downloadUrl(fileUrl, `${plainText(book.title)} chapter ${number}`);
  return `<div class="chapter-actions">
            <a class="chapter-action" href="${escapeHtml(fileUrl)}" target="_blank"
              rel="noopener noreferrer" aria-label="Read ${escapeHtml(title)}">${ICON_READ}<span
                class="chapter-action-label">Read</span></a>${
                  download
                    ? `
            <a class="chapter-action" href="${escapeHtml(download)}" rel="noopener"
              aria-label="Download ${escapeHtml(title)} as PDF">${ICON_DOWNLOAD}<span
                class="chapter-action-label">Download</span></a>`
                    : ''
                }
          </div>`;
}

function chapterList(chapters, book) {
  if (chapters.length === 0) {
    return `<p class="book-empty">No chapters have been published yet.</p>`;
  }
  return `<ol class="chapter-list">
        ${chapters
          .map((chapter, index) => {
            const number = chapterNumber(chapter, index);
            const title = plainText(chapter.title) || `Chapter ${number}`;
            const summary = plainText(chapter.summary);
            return `<li class="chapter-item" id="chapter-${number}">
          <span class="chapter-num" aria-hidden="true">${escapeHtml(String(number))}</span>
          <div class="chapter-body">
            <h3>${escapeHtml(title)}</h3>
            ${summary ? `<p>${escapeHtml(summary)}</p>` : ''}
          </div>
          ${chapterActions(chapter, book, index)}
        </li>`;
          })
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
  const adult = isAdultRating(book.ageRating);
  /* Keep the description near 150 characters, which is the length Google
     usually shows. The blurb leads, and the author follows as a short byline. */
  const blurbLine = shorten(blurb, 120);
  const description = blurbLine
    ? `${/[.!?…]$/.test(blurbLine) ? blurbLine : `${blurbLine}.`} By ${AUTHOR_NAME}.`
    : `${title} by ${AUTHOR_NAME}, published by ${SITE_NAME}.`;

  const bookJsonLd = {
    '@type': 'Book',
    '@id': `${canonical}#book`,
    name: title,
    description: blurb,
    genre: plainText(book.genre) || undefined,
    image: coverUrl || undefined,
    url: canonical,
    author: { '@id': `${SITE_URL}/braxton#person` },
    publisher: { '@id': `${SITE_URL}/#organization` }
  };

  const parts = chapterParts(chapters, canonical);
  if (parts.length > 0) bookJsonLd.hasPart = parts;

  const jsonLd = escapeJson({
    '@context': 'https://schema.org',
    '@graph': [bookJsonLd, breadcrumbJsonLd(book, canonical)]
  });

  const body = `    <section class="section book-page" aria-labelledby="book-title">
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
            <p class="book-byline">by <a href="${AUTHOR_URL}" rel="author">${escapeHtml(AUTHOR_NAME)}</a></p>
            ${subtitle ? `<p class="book-subtitle">${escapeHtml(subtitle)}</p>` : ''}
            <ul class="book-chips">
              ${genreChips(book)}
              ${adult ? '<li class="book-chip book-chip--age">18+</li>' : ''}
              <li class="book-chip book-chip--muted">${escapeHtml(chapterCountLabel(chapters.length))}</li>
            </ul>
            ${
              adult
                ? `<p class="book-notice" role="note">18+ — for adult readers</p>`
                : ''
            }
            ${
              blurb
                ? `<div class="book-blurb-block">
              <p class="book-blurb-preview"><span class="clamp-4">${escapeHtml(blurb)}</span></p>
              ${
                blurb.length > 220
                  ? `<details class="book-about">
                <summary>About this book</summary>
                <div class="book-about-body"><p>${escapeHtml(blurb)}</p></div>
              </details>`
                  : ''
              }
            </div>`
                : ''
            }
            ${bookActions(book)}
          </div>
        </article>

        <section class="book-chapters" aria-labelledby="chapters-title">
          <h2 id="chapters-title">Chapters (${chapters.length})</h2>
          ${chapterList(chapters, book)}
        </section>
      </div>
    </section>${stickyActions(book)}`;

  return renderPage({
    title: `${title} by Braxton Bruzzzy — Books — ${SITE_NAME}`,
    description,
    canonical,
    ogType: 'book',
    ogImage: coverUrl || LOGO_URL,
    imageAlt: coverUrl ? `Cover of ${title}` : `${SITE_NAME} logo`,
    jsonLd,
    currentPage: 'books',
    bodyClass: `books-shell${publicAssetUrl(book.fileUrl) ? ' has-book-bar' : ''}`,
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
        <div class="book-actions">
          <a class="btn btn-primary" href="/books">See all books</a>
          <a class="btn btn-ghost" href="/">Back to BraxCode</a>
        </div>
      </div>
    </section>`;

  return renderPage({
    title: `Book not found — ${SITE_NAME}`,
    description: 'That book could not be found on braxcode.com.',
    canonical: BOOKS_URL,
    ogType: 'website',
    noindex: true,
    currentPage: 'books',
    bodyClass: 'books-shell',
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
        <div class="book-actions">
          <a class="btn btn-primary" href="/">Back to BraxCode</a>
        </div>
      </div>
    </section>`;

  return renderPage({
    title: `Books unavailable — ${SITE_NAME}`,
    description: 'The books library could not be loaded.',
    canonical: BOOKS_URL,
    noindex: true,
    currentPage: 'books',
    bodyClass: 'books-shell',
    body
  });
}

module.exports = {
  renderBooksIndex,
  renderBookPage,
  renderNotFound,
  renderBooksError
};
