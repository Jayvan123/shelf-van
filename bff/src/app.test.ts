import { describe, it, expect, vi, beforeEach } from 'vitest';
import { app } from './app.js';
import { cached } from './cache.js';
import { extractCleanKey, normalizeSearchResponse, normalizeBookDetail } from './normalizers.js';
import { parsePage, MAX_PAGE } from './http.js';
import { normalizeGoogleVolume } from './googleBooks.js';

describe('http helpers', () => {
  it('clamps page numbers', () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage('abc')).toBe(1);
    expect(parsePage('-5')).toBe(1);
    expect(parsePage('999999')).toBe(MAX_PAGE);
    expect(parsePage('3')).toBe(3);
  });
});

describe('routes (no network)', () => {
  it('health is ok and uncached', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('empty search returns an empty list', async () => {
    const res = await app.request('/api/search?q=%20%20');
    expect(await res.json()).toEqual({ total: 0, page: 1, books: [] });
  });

  it('rejects malformed book keys before any upstream call', async () => {
    const res = await app.request('/api/books/not-a-key');
    expect(res.status).toBe(400);
    expect(((await res.json()) as { code: string }).code).toBe('BAD_REQUEST');
  });

  it('rejects non-numeric cover ids', async () => {
    expect((await app.request('/api/cover/abc')).status).toBe(400);
  });
});

describe('cached()', () => {
  beforeEach(() => vi.useRealTimers());

  it('coalesces concurrent misses into one load and then serves hits', async () => {
    const load = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 10));
      return { n: 1 };
    });
    const key = `test:${Math.random()}`;
    const [a, b] = await Promise.all([cached(key, 60, load), cached(key, 60, load)]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(a.value).toBe(b.value);
    const c = await cached(key, 60, load);
    expect(c.hit).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('does not cache failures', async () => {
    const key = `test:${Math.random()}`;
    const load = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('ok');
    await expect(cached(key, 60, load)).rejects.toThrow('boom');
    expect((await cached(key, 60, load)).value).toBe('ok');
  });
});

describe('normalizers', () => {
  it('extracts clean keys', () => {
    expect(extractCleanKey('/works/OL45804W')).toBe('OL45804W');
    expect(extractCleanKey('OL1M')).toBe('OL1M');
  });

  it('normalizes search docs and marks IA scans readable', () => {
    const res = normalizeSearchResponse(
      { numFound: 1, docs: [{ key: '/works/OL1W', title: 'T', author_name: ['A'], cover_i: 5, ia: ['x'] }] },
      1
    );
    expect(res.books[0]).toMatchObject({ key: 'OL1W', isReadable: true, coverUrl: '/api/cover/5?size=M' });
  });

  it('builds an archive.org reader URL from an edition ocaid', () => {
    const d = normalizeBookDetail({ title: 'T' }, 'OL1W', { ocaid: 'abc' });
    expect(d.readerUrl).toContain('archive.org/embed/abc');
  });

  it('normalizes google volumes and upgrades http covers', () => {
    const b = normalizeGoogleVolume({
      id: 'v1',
      volumeInfo: { title: 'G', imageLinks: { thumbnail: 'http://x/y&edge=curl' }, publishedDate: '2001-02' },
    });
    expect(b).toMatchObject({ key: 'gb_v1', firstPublishYear: 2001, coverUrl: 'https://x/y' });
  });
});
