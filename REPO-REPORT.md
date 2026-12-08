# BraxCode portfolio — repository report

A one-page orientation for anyone (human or AI) picking this repo up cold.
Everything below was read from the code in this repository; where something is
an inference it is marked **likely** or **check**.

- **Live site:** https://braxcode.com
- **Repo:** https://github.com/8088-Braxdev/braxcode-portfolio
- **Owner:** Braxton Bruzzzy, BraxCode Digitals Foundation, Mwanza, Tanzania
- **Hosting:** Vercel, project root = repo root, deployed from `main`
- **Admin app:** a separate project (Admin-BraxCode) writes the Supabase rows
  these pages read. It is **not** in this repo and must not be modified from it.

---

## 1. What this project is

A marketing site plus one server-rendered content section, with no framework
and no build step:

| Layer | Technology |
| --- | --- |
| Pages | Hand-written HTML5, one file per page |
| Styles | Two plain stylesheets (`site.css`, `nexus.css`), CSS custom properties, mobile-first |
| Browser JS | Vanilla ES5/ES2017 in small IIFE files, no bundler, no imports |
| Server | Vercel Node serverless functions in `api/`, CommonJS (`module.exports`) |
| Data | Supabase (PostgREST over HTTPS), anon key for reads, service-role key for the orders insert |
| AI | Groq Chat Completions (`openai/gpt-oss-120b`) proxied by `api/chat.js` |

There is **no** `package.json`, no lockfile, no test suite, no linter config,
no TypeScript and no CI. Verification is manual: serve the folder, check the
pages, and `node --check` the JS files you touch.

## 2. File map

```
index.html             Home page: hero, services, stack, live projects, pricing, about, contact.
                       Contains the inline SVG logo sprite (#brax-logo) used by the header,
                       hero and footer, plus the Organization/WebSite/Service JSON-LD.
gallery.html           Full project gallery. Loads @supabase/supabase-js from jsDelivr and
                       has its own inline scripts (filters/search). Self-contained page.
braxton.html           Founder + author page. Compact "author-book-banner" links to /books.
                       Loads home.js (nav) and shares site.css.
nexus.html             Nexus AI chat page. Loads @supabase/supabase-js + nexus.js.
nexus.js               Chat client: streams/posts to /api/chat, renders the project brief,
                       posts the brief to /api/submit-order, handles [OPEN_GALLERY].
nexus.css              Styles for the chat page only (separate design language).
vault.html             BraxCode Vault: free downloads page (prompts, templates, extensions,
                       cheat sheet). Static, indistinguishable from the rest of the site.
vault.js               Vault behaviour: mobile nav toggle + fetch+clipboard copy buttons.
privacy.html           Privacy policy.
terms.html             Terms of service.
projects.js            Shared live-project loader. Holds the public Supabase URL and the
                       publishable key, caches rows in sessionStorage for 10 min, renders
                       project cards into a grid, hides the section when there is nothing.
home.js                Homepage behaviour: mobile nav toggle, active-section highlighting,
                       then BraxProjects.init() for #projectGrid.
site.css               All site styles except the Nexus page. ~2,060 lines.
robots.txt             Allow-all + sitemap pointers.
sitemap.xml            Static sitemap for the HTML pages (/sitemap-books.xml is generated).
vercel.json            cleanUrls, /books + /books/:slug + /sitemap-books.xml rewrites,
                       www -> apex redirect, security headers, logo cache header.
api/books.js           GET /books        -> server-rendered library page.
api/book.js            GET /books/:slug  -> server-rendered book page, 404 for unknown/private.
api/sitemap-books.js   GET /sitemap-books.xml -> generated sitemap for books + chapters.
api/_lib/supabase.js   PostgREST reads (books, chapters), 8 s timeout, row mappers.
api/_lib/html.js       escapeHtml, escapeJson, publicAssetUrl, downloadUrl.
api/_lib/layout.js     <head> + header + footer shell for the /books pages.
api/_lib/views.js      All /books markup: featured block, grid, detail page, chapter rows,
                       sticky phone bar, error/404 pages, JSON-LD.
api/chat.js            POST /api/chat. Origin allowlist, GROQ_KEY_1..3 rotation, and the
                       full Nexus system prompt + company facts live in this file.
api/submit-order.js    POST /api/submit-order. Honeypot, in-memory rate limit (5 / 10 min /
                       IP), inserts into Supabase `orders` with the service-role key.
```

## 3. Routes

`cleanUrls: true`, so `braxton.html` is served at `/braxton`, and static files
are served at their own paths.

| URL | Served by |
| --- | --- |
| `/` | `index.html` |
| `/gallery.html` | `gallery.html` |
| `/braxton` | `braxton.html` |
| `/nexus.html` | `nexus.html` |
| `/vault.html` | `vault.html` |
| `/privacy.html`, `/terms.html` | static |
| `/books` | rewrite -> `api/books` |
| `/books/:slug` | rewrite -> `api/book?slug=:slug` |
| `/sitemap-books.xml` | rewrite -> `api/sitemap-books` |
| `/api/chat` | `api/chat.js` (POST only) |
| `/api/submit-order` | `api/submit-order.js` (POST only) |

`www.braxcode.com/*` permanently redirects to `braxcode.com/*`.

## 4. Supabase

Project ref `lopjjyxeypggctwxgrjo` (`https://lopjjyxeypggctwxgrjo.supabase.co`).

**Tables used here**

- `projects` — `title, description, tags, image_url, live_url, github_url, created_at`.
  Read directly from the browser with the publishable key; rows without a
  `live_url` are filtered out client-side.
- `books` — `id, slug, title, subtitle, series, genre, blurb, cover_url, file_url,
  age_rating, sort_order, status, updated_at`. Public reads filter
  `status = 'published'` and order by `sort_order` then `title`.
- `chapters` — `id, book_id, number, title, summary, sort_order, file_url, status`.
  Public reads filter `status = 'published'`, ordered by `number`, `sort_order`.
- `orders` — written only by `api/submit-order.js` with the service-role key
  (`project, contact, scope, budget, timeline, status`).

**Storage buckets**

- `book-covers` — public; cover images.
- `book-downloads` — public; chapter/back-matter PDFs. Links go through
  `downloadUrl()`, which appends `?download=<slug>.pdf` so Supabase returns a
  `Content-Disposition: attachment`.
- `book-files` — **private**. `publicAssetUrl()` refuses to emit any URL that
  points into it, and any such value from the database is silently dropped.

**Security model:** the browser only ever holds the publishable/anon key.
RLS on `books` and `chapters` is what keeps unpublished rows out; the API layer
also filters by `status`, so both must stay in sync. The service-role key is
used only inside `api/submit-order.js`, never shipped to the client.

## 5. Environment variables

Set in the Vercel dashboard (nothing secret is committed):

| Variable | Used by |
| --- | --- |
| `SUPABASE_URL` | `api/_lib/supabase.js`, `api/submit-order.js` |
| `SUPABASE_ANON_KEY` | `api/_lib/supabase.js` |
| `SUPABASE_SERVICE_ROLE_KEY` | `api/submit-order.js` |
| `GROQ_KEY_1`, `GROQ_KEY_2`, `GROQ_KEY_3` | `api/chat.js` (random pick; at least one required) |

The public Supabase URL and publishable key are intentionally hard-coded in
`projects.js` and `gallery.html` — they are public by design. Do not replace
them with the service-role key, and do not add the service-role key to any
client file.

## 6. Conventions to follow

- **Mobile-first CSS.** Base rules target a ~360 px phone; `min-width` media
  queries at ~620/760/900/1280 px add columns and desktop spacing. Never
  desktop-first, never `!important` for layout.
- **Design tokens** live in `:root` in `site.css`: dark backgrounds (`--bg`,
  `--bg2`, `--bg3`), coral accent (`--coral`, `--coral2`), glass surfaces,
  `--font-h` Orbitron for headings, `--font-b` Rajdhani for body, `--font-c`
  monospace for labels. Use them; do not hard-code new colours.
- **Class naming** is flat and descriptive (`.card-grid`, `.vault-card`,
  `.book-chapter`, `.is-active`), with a section banner comment (`/* ===== X ===== */`)
  before each block in `site.css`.
- **Server markup** is built with template literals in `api/_lib/*.js`. Every
  database value goes through `escapeHtml` / `escapeJson`. Keep helper logic
  (`publicAssetUrl`, `downloadUrl`, slug patterns) in `api/_lib/html.js` rather
  than in templates.
- **Handlers** return 405 with an `Allow` header for wrong methods, set
  `Cache-Control` explicitly (`s-maxage=300, stale-while-revalidate=3600` for
  book pages, `no-store` on errors), and log with `console.error`.
- **No client-side dependencies** beyond the jsDelivr Supabase SDK on the two
  pages that need it. Do not add a framework or a bundler.
- **All user-facing copy is English**; the owner speaks Swahili, so PR/report
  prose can be either.

## 7. How to run and check locally

There is nothing to install for the static pages:

```bash
python3 -m http.server 3002      # serves the repo root
# http://127.0.0.1:3002/vault.html
```

The API routes only run under Vercel (`npx vercel dev`) because they are
serverless functions, and they need the environment variables above. Without
them `/books` returns the 500 error page by design.

Checks used in practice:

```bash
node --check api/book.js api/books.js vault.js home.js projects.js
curl -sI http://127.0.0.1:3002/vault.html     # 200 for static pages
```

For the /books pages, a throwaway Node harness that requires the handlers with
fake `req`/`res` objects (and the live Supabase env vars) renders them without
Vercel; keep such a harness out of the commit.

## 8. Gotchas (read before editing)

1. **The header and footer are duplicated in three places.** `index.html` (and
   the other static pages) carry their own copy, `api/_lib/layout.js` renders
   one for `/books`, and `vault.html` includes its own. A nav change means
   editing every copy, or `/books` will drift from the rest of the site.
2. **`index.html` uses an SVG sprite** (`<use href="#brax-logo">`), while
   `vault.html` uses the PNG logo and `layout.js` embeds its own sprite copy.
   Do not remove the sprite from `index.html`.
3. **`api/_lib/views.js` owns all book markup.** `api/books.js` and
   `api/book.js` only handle methods, caching and status codes.
4. **`findPublishedBook()` returns `chapterCount: 0`** because it does not
   count chapters. The detail page must use `chapters.length` (see
   `chapterCountLabel`), never `book.chapterCount`, on the book page.
5. **View transitions were deliberately removed** from `site.css`
   (`@view-transition`, `::view-transition-*`, `view-transition-name`) because
   they produced `InvalidStateError: Transition was aborted because of invalid
   state` on `/books`. `nexus.css` still opts in on its own page; do not copy
   that opt-in back into `site.css`.
6. **Private book files** must never be linked. Add new download surfaces
   through `downloadUrl()`/`publicAssetUrl()` so the `book-files` guard applies.
7. **`api/submit-order.js` requires `@supabase/supabase-js`**, but the repo has
   no `package.json` and therefore no declared dependency. The function will
   fail with `Cannot find module` unless the package is available at runtime.
   **Check** how it behaves on Vercel before relying on the order form; the fix
   is to add a minimal `package.json` (or replace the SDK with a `fetch` call to
   PostgREST).
8. **`gallery.html` and `nexus.html`** load the Supabase SDK from jsDelivr with
   a floating `@2` tag. They are the only external script dependencies.
9. **The Nexus system prompt is product logic.** It lives inside
   `api/chat.js` (`buildContext`) and encodes pricing, availability and the
   "never invent facts" rule. Update it there, not in the chat UI.

## 9. Current content state

- One published book: `evil-thoughts` ("Evil Thoughts", series "Evil Thoughts",
  genre "Psychological Sci-Fi", 18+, cover in `book-covers`, `file_url` null),
  with four published chapters whose PDFs live in `book-downloads`.
  Because `books.file_url` is null, the book page shows no sticky phone action
  bar and the library's featured block shows only "View details".
- The Vault page expects five files under `vault/`:
  `security-audit-prompt.txt`, `6-ai-files-templates.zip`,
  `install-extensions.txt`, `6-extensions-list.md`,
  `git-github-cheat-sheet.pdf`. **They are not in this repository yet**, so
  every Copy button and Download link on `/vault.html` currently returns 404.
  Unpack the owner's `vault-assets.zip` into the repo root (it produces the
  `vault/` folder) to make the page functional.
- `/sitemap-books.xml` is generated; `sitemap.xml` is hand-maintained and now
  lists `/vault.html`.

## 10. Deployment checklist

1. `node --check` on every JS file touched.
2. Serve the folder and open the edited pages at 360, 390 and 1280 px; check
   no horizontal scroll and that buttons stay ≥44 px tall.
3. For `/books`, run the handler harness or `vercel dev` with the Supabase env
   vars and confirm 200 / 404 / 405 behaviour and that `Cache-Control` is set.
4. Merge to `main`; Vercel deploys automatically. There is no staging
   environment, so the pull request preview URL is the only pre-production check.
5. After deploy, verify the live page and the console (the site previously
   logged view-transition errors).
