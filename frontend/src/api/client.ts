import type { BookDetail, SearchResponse } from '../types/index.ts';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export type SearchProvider = 'all' | 'openlibrary' | 'googlebooks';

export function resolveCoverUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const baseUrl = import.meta.env.VITE_API_URL || '';
  return `${baseUrl}${url}`;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const FRIENDLY: Record<number, string> = {
  404: 'That book was not found.',
  429: 'Book service is currently busy. Please wait a moment and try again.',
  502: 'The book providers are not responding. Please try again.',
  504: 'The book service took too long to respond. Please try again.',
};

/** Single request path: abort support, uniform error mapping using the BFF `{error, code}` contract. */
async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError('Network error. Check your connection and try again.', 0, 'NETWORK');
  }

  if (response.ok) return response.json() as Promise<T>;

  let code: string | undefined;
  let message = FRIENDLY[response.status] || `Request failed (${response.status})`;
  try {
    const body = (await response.json()) as { error?: string; code?: string };
    code = body.code;
    if (!FRIENDLY[response.status] && body.error) message = body.error;
  } catch {
    // non-JSON error body
  }
  throw new ApiError(message, response.status, code);
}

const EMPTY: SearchResponse = { total: 0, page: 1, books: [] };

export async function searchBooks(
  query: string,
  page: number = 1,
  provider: SearchProvider = 'all',
  signal?: AbortSignal
): Promise<SearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) return EMPTY;
  return request(
    `/search?q=${encodeURIComponent(trimmed)}&page=${page}&provider=${encodeURIComponent(provider)}`,
    signal
  );
}

export async function getSubjectBooks(
  subject: string,
  page: number = 1,
  signal?: AbortSignal
): Promise<SearchResponse> {
  const clean = subject.trim().toLowerCase().replace(/\s+/g, '_');
  if (!clean) return EMPTY;
  return request(`/subjects/${encodeURIComponent(clean)}?page=${page}`, signal);
}

export async function getBookDetail(key: string, signal?: AbortSignal): Promise<BookDetail> {
  const cleanKey = key.replace(/^\/+/, '');
  return request(`/books/${encodeURIComponent(cleanKey)}`, signal);
}
