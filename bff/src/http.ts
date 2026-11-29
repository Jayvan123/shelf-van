import type { Context } from 'hono';
import { OpenLibraryError, RateLimitError, NotFoundError } from './client.js';
import { ProviderError } from './googleBooks.js';

export const MAX_PAGE = 100;
export const MAX_QUERY_LENGTH = 200;

export function parsePage(raw: string | undefined): number {
  const n = parseInt(raw || '1', 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_PAGE);
}

/** Edge/browser caching so repeat views never reach the BFF (Vercel CDN honours s-maxage). */
export function cacheHeaders(c: Context, seconds: number, hit = false) {
  c.header(
    'Cache-Control',
    `public, max-age=${Math.min(seconds, 300)}, s-maxage=${seconds}, stale-while-revalidate=${seconds * 2}`
  );
  c.header('X-Cache', hit ? 'HIT' : 'MISS');
}

/** One place that maps upstream failures to a stable JSON error contract. */
export function errorResponse(c: Context, err: unknown, fallback: string) {
  if (err instanceof RateLimitError || (err instanceof ProviderError && err.status === 429)) {
    c.header('Retry-After', '5');
    return c.json({ error: 'Book service is busy. Please try again shortly.', code: 'RATE_LIMITED' }, 429);
  }
  if (err instanceof NotFoundError || (err instanceof ProviderError && err.status === 404)) {
    return c.json({ error: 'Book not found', code: 'NOT_FOUND' }, 404);
  }
  if (err instanceof OpenLibraryError && err.status === 504) {
    return c.json({ error: 'Upstream book service timed out', code: 'UPSTREAM_TIMEOUT' }, 504);
  }
  if (err instanceof OpenLibraryError || err instanceof ProviderError) {
    console.error('[Upstream Error]', err.message);
    return c.json({ error: 'Upstream book service failed', code: 'UPSTREAM_ERROR' }, 502);
  }
  console.error('[BFF Error]', fallback, err);
  return c.json({ error: fallback, code: 'INTERNAL_ERROR' }, 500);
}
