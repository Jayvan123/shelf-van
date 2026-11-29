import { describe, it, expect, vi, afterEach } from 'vitest';
import { searchBooks, getBookDetail, ApiError } from './client.ts';

const mockFetch = (status: number, body: unknown) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

afterEach(() => vi.unstubAllGlobals());

describe('api client', () => {
  it('returns an empty result without calling the network for blank queries', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    expect(await searchBooks('   ')).toEqual({ total: 0, page: 1, books: [] });
    expect(f).not.toHaveBeenCalled();
  });

  it('maps 429 to a friendly ApiError with the BFF code', async () => {
    mockFetch(429, { error: 'x', code: 'RATE_LIMITED' });
    await expect(getBookDetail('OL1W')).rejects.toMatchObject({ status: 429, code: 'RATE_LIMITED' });
  });

  it('maps network failures to ApiError(NETWORK)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const err = await getBookDetail('OL1W').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('NETWORK');
  });
});
