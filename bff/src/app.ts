import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
import { cached, TTL_SEARCH, TTL_SUBJECT, TTL_BOOK_DETAIL, TTL_DEGRADED } from './cache.js';
import { fetchFromOpenLibrary, USER_AGENT } from './client.js';
import {
  extractCleanKey,
  normalizeSearchResponse,
  normalizeSubjectResponse,
  type OpenLibrarySearchRawResponse,
  type OpenLibrarySubjectRawResponse,
} from './normalizers.js';
import { searchGoogleBooks, getGoogleBookDetail } from './googleBooks.js';
import { loadOpenLibraryBook } from './bookService.js';
import { cacheHeaders, errorResponse, parsePage, MAX_QUERY_LENGTH } from './http.js';
import type { BookSummary, SearchResponse } from './types.js';

export const app = new Hono();
const api = new Hono();

const PROVIDERS = ['all', 'openlibrary', 'googlebooks'] as const;
type Provider = (typeof PROVIDERS)[number];

// Middlewares
app.use('*', logger());
app.use('*', secureHeaders());
app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Accept'],
    maxAge: 86400,
  })
);

app.onError((err, c) => {
  console.error('[BFF Error]', err);
  // Never leak internal messages to clients.
  return c.json({ error: 'Internal Server Error', code: 'INTERNAL_ERROR' }, 500);
});

api.get('/health', (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json({ status: 'ok', service: 'ShelfVan BFF', timestamp: new Date().toISOString() });
});

/** Same work from two providers: match on title + author tail, not title alone. */
function dedupeKey(book: BookSummary): string {
  const title = book.title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const author = (book.authors[0] || '').toLowerCase().replace(/[^a-z]/g, '');
  return `${title}|${author.slice(-8)}`;
}

function mergeResults(ol: BookSummary[], gb: BookSummary[]): BookSummary[] {
  const seen = new Set<string>();
  const out: BookSummary[] = [];
  const push = (b: BookSummary) => {
    const k = dedupeKey(b);
    if (!b.title || seen.has(k)) return;
    seen.add(k);
    out.push(b);
  };
  const max = Math.max(ol.length, gb.length);
  for (let i = 0; i < max; i++) {
    if (i < gb.length) push(gb[i]);
    if (i < ol.length) push(ol[i]);
  }
  return out;
}

const searchOpenLibrary = async (q: string, page: number, limit: number) =>
  normalizeSearchResponse(
    await fetchFromOpenLibrary<OpenLibrarySearchRawResponse>(
      `/search.json?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`
    ),
    page
  );

// GET /api/search?q=&page=&provider=all|openlibrary|googlebooks
api.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim().slice(0, MAX_QUERY_LENGTH);
  const page = parsePage(c.req.query('page'));
  const requested = (c.req.query('provider') || 'all').toLowerCase();
  const provider: Provider = (PROVIDERS as readonly string[]).includes(requested)
    ? (requested as Provider)
    : 'all';

  if (!q) {
    return c.json({ total: 0, page: 1, books: [] } satisfies SearchResponse);
  }

  const key = `search:${provider}:${q.toLowerCase()}:${page}`;

  try {
    let degraded = false;
    const { value, hit } = await cached<SearchResponse>(
      key,
      (v) => (degraded || v.books.length === 0 ? TTL_DEGRADED : TTL_SEARCH),
      async () => {
        if (provider === 'googlebooks') return searchGoogleBooks(q, page, 20);
        if (provider === 'openlibrary') return searchOpenLibrary(q, page, 20);

        const [ol, gb] = await Promise.allSettled([
          searchOpenLibrary(q, page, 15),
          searchGoogleBooks(q, page, 15),
        ]);
        if (ol.status === 'rejected' && gb.status === 'rejected') throw ol.reason;
        degraded = ol.status === 'rejected' || gb.status === 'rejected';

        const olRes = ol.status === 'fulfilled' ? ol.value : { total: 0, books: [] as BookSummary[] };
        const gbRes = gb.status === 'fulfilled' ? gb.value : { total: 0, books: [] as BookSummary[] };
        const books = mergeResults(olRes.books, gbRes.books);
        return { total: Math.max(olRes.total + gbRes.total, books.length), page, books };
      }
    );
    cacheHeaders(c, degraded ? 30 : TTL_SEARCH, hit);
    return c.json(value);
  } catch (err) {
    return errorResponse(c, err, 'Search failed');
  }
});

// GET /api/subjects/:subject?page=
api.get('/subjects/:subject', async (c) => {
  const subject = (c.req.param('subject') || '')
    .toLowerCase()
    .trim()
    .slice(0, 80)
    .replace(/\s+/g, '_');
  const page = parsePage(c.req.query('page'));

  if (!subject) {
    return c.json({ total: 0, page: 1, books: [] } satisfies SearchResponse);
  }

  try {
    const { value, hit } = await cached<SearchResponse>(`subject:${subject}:${page}`, TTL_SUBJECT, async () => {
      const offset = (page - 1) * 20;
      const raw = await fetchFromOpenLibrary<OpenLibrarySubjectRawResponse>(
        `/subjects/${encodeURIComponent(subject)}.json?limit=20&offset=${offset}`
      );
      return normalizeSubjectResponse(raw, page);
    });
    cacheHeaders(c, TTL_SUBJECT, hit);
    return c.json(value);
  } catch (err) {
    return errorResponse(c, err, 'Failed to retrieve catalog books');
  }
});

// GET /api/books/:key  (Open Library work/edition id, or gb_<volumeId>)
api.get('/books/:key', async (c) => {
  const cleanKey = extractCleanKey(c.req.param('key'));
  // Ids are short alphanumerics; reject anything else before it reaches an upstream URL.
  if (!/^(OL\d+[WM]|gb[_:][\w-]{1,40})$/i.test(cleanKey)) {
    return c.json({ error: 'Invalid book key', code: 'BAD_REQUEST' }, 400);
  }

  try {
    const { value, hit } = await cached(`book:${cleanKey}`, TTL_BOOK_DETAIL, () =>
      /^gb[_:]/i.test(cleanKey)
        ? getGoogleBookDetail(cleanKey.replace(/^gb[_:]/i, ''))
        : loadOpenLibraryBook(cleanKey)
    );
    cacheHeaders(c, TTL_BOOK_DETAIL, hit);
    return c.json(value);
  } catch (err) {
    return errorResponse(c, err, 'Failed to retrieve book details');
  }
});

// GET /api/cover/:coverId?size=S|M|L  (streams; covers are immutable per id)
api.get('/cover/:coverId', async (c) => {
  const coverId = c.req.param('coverId');
  const sizeParam = (c.req.query('size') || 'M').toUpperCase();
  const size = ['S', 'M', 'L'].includes(sizeParam) ? sizeParam : 'M';

  if (!/^\d{1,12}$/.test(coverId)) {
    return c.text('Invalid cover ID', 400);
  }

  try {
    const res = await fetch(`https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg?default=false`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok || !res.body) {
      // Cache misses briefly so broken covers don't hammer upstream.
      c.header('Cache-Control', 'public, max-age=300, s-maxage=3600');
      return c.text('Cover not found', 404);
    }

    c.header('Content-Type', res.headers.get('content-type') || 'image/jpeg');
    c.header('Cache-Control', 'public, max-age=86400, s-maxage=604800, immutable');
    return c.body(res.body);
  } catch {
    return c.text('Failed to load cover image', 502);
  }
});

// Mount on /api and on / (in case a reverse proxy strips the prefix)
app.route('/api', api);
app.route('/', api);

export default app;
