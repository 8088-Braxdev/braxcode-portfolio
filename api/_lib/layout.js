/* Shared document shell for the server-rendered /books pages.
   Mirrors the header, logo sprite and footer used by the static pages. */

'use strict';

const { escapeHtml } = require('./html');

const SITE_URL = 'https://braxcode.com';
const SITE_NAME = 'BraxCode Digitals Foundation';
const LOGO_URL = `${SITE_URL}/BraxCode-Logo.png`;

const LOGO_SPRITE = `
  <svg class="svg-sprite" width="0" height="0" aria-hidden="true" focusable="false">
    <symbol id="brax-logo" viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="88" fill="none" stroke="#ff4c4c" stroke-width="5" />
      <path d="M100 12 L100 4" stroke="#ff4c4c" stroke-width="3" stroke-linecap="round" />
      <circle cx="100" cy="4" r="2.5" fill="#ff4c4c" />
      <path d="M25 55 L14 46 L6 46" stroke="#ff4c4c" stroke-width="2.5" stroke-linecap="round" fill="none" />
      <circle cx="4" cy="46" r="2.5" fill="#ff4c4c" />
      <path d="M170 62 L180 52 L188 52" stroke="#ff4c4c" stroke-width="2.5" stroke-linecap="round" fill="none" />
      <circle cx="190" cy="52" r="2.5" fill="#ff4c4c" />
      <path d="M158 170 L166 180 L166 188" stroke="#ff4c4c" stroke-width="2.5" stroke-linecap="round" fill="none" />
      <circle cx="166" cy="192" r="2.5" fill="#ff4c4c" />
      <path d="M42 165 L30 178 L22 178" stroke="#ff4c4c" stroke-width="2.5" stroke-linecap="round" fill="none" />
      <circle cx="18" cy="178" r="2.5" fill="#ff4c4c" />
      <circle cx="100" cy="100" r="72" fill="none" stroke="#ff4c4c" stroke-width="2" stroke-dasharray="6 4"
        opacity="0.5" />
      <path d="M118 18 L68 105 L98 105 L82 182 L148 82 L112 82 Z" fill="#ff4c4c" opacity="0.9" />
      <path d="M118 18 L68 105 L98 105 L82 182 L148 82 L112 82 Z" fill="none" stroke="#ff6b6b" stroke-width="1.5"
        opacity="0.6" />
      <circle cx="140" cy="138" r="3" fill="#ff4c4c" opacity="0.7" />
      <circle cx="60" cy="80" r="3" fill="#ff4c4c" opacity="0.7" />
      <path d="M138 138 L152 138 L158 130" stroke="#ff4c4c" stroke-width="1.5" fill="none" opacity="0.6" />
      <path d="M60 80 L46 80 L40 88" stroke="#ff4c4c" stroke-width="1.5" fill="none" opacity="0.6" />
    </symbol>
  </svg>`;

function header(currentPage) {
  const current = (page) => (currentPage === page ? ' aria-current="page"' : '');
  return `
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/">
        <svg class="brand-logo" width="38" height="38" role="img" aria-label="BraxCode logo">
          <use href="#brax-logo"></use>
        </svg>
        <span class="brand-text">
          <span class="brand-name">BraxCode</span>
          <span class="brand-sub">Digitals Foundation</span>
        </span>
      </a>

      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav"
        aria-label="Open menu">
        <span class="nav-toggle-bars" aria-hidden="true">
          <span></span><span></span><span></span>
        </span>
      </button>

      <nav class="site-nav" id="site-nav" aria-label="Main">
        <a href="/#services">Services</a>
        <a href="/#projects">Projects</a>
        <a href="/books"${current('books')}>Books</a>
        <a href="/vault.html"${current('vault')}>Vault</a>
        <a href="/#pricing">Pricing</a>
        <a href="/#about">About</a>
        <a href="/#contact">Contact</a>
      </nav>
    </div>
  </header>`;
}

const FOOTER = `
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <div class="footer-brand">
        <svg width="26" height="26" aria-hidden="true">
          <use href="#brax-logo"></use>
        </svg>
        <span>© 2026 BraxCode Digitals Foundation</span>
      </div>
      <nav class="footer-nav" aria-label="Footer">
        <a href="/braxton">About Braxton</a>
        <a href="/books">Books</a>
        <a href="/gallery.html">Project gallery</a>
        <a href="/vault.html">Vault</a>
        <a href="https://devshowcase.braxcode.com" target="_blank" rel="noopener noreferrer">DevShowcase</a>
        <a href="/privacy.html">Privacy</a>
        <a href="/terms.html">Terms</a>
      </nav>
    </div>
  </footer>`;

function renderPage(options) {
  const title = options.title;
  const description = options.description;
  const canonical = options.canonical;
  const ogType = options.ogType || 'website';
  const image = options.ogImage || LOGO_URL;
  const jsonLd = options.jsonLd || '';
  const noindex = options.noindex === true;
  const currentPage = options.currentPage || '';
  const bodyClass = options.bodyClass ? ` class="${escapeHtml(options.bodyClass)}"` : '';

  return `<!doctype html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="theme-color" content="#050507" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow'}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />

  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:alt" content="${escapeHtml(options.imageAlt || `${SITE_NAME} artwork`)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&amp;family=Rajdhani:wght@400;600;700&amp;display=swap"
    rel="stylesheet" />
  <link rel="icon" type="image/png" href="/BraxCode-Logo.png" />
  <link rel="stylesheet" href="/site.css" />${jsonLd ? `\n\n  <script type="application/ld+json">\n${jsonLd}\n  </script>` : ''}
</head>

<body${bodyClass}>
  <a class="skip-link" href="#main">Skip to content</a>
${LOGO_SPRITE}
${header(currentPage)}

  <main id="main">
${options.body}
  </main>
${FOOTER}

  <script src="/home.js" defer></script>
</body>

</html>
`;
}

module.exports = {
  SITE_URL,
  SITE_NAME,
  LOGO_URL,
  renderPage
};
