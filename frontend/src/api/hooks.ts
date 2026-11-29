import { useQuery } from '@tanstack/react-query';
import { searchBooks, getSubjectBooks, getBookDetail, ApiError, type SearchProvider } from './client.ts';
import type { SearchResponse } from '../types/index.ts';

const MINUTE = 60 * 1000;

/**
 * Keep the previous page on screen while paginating the SAME search/subject (no flash),
 * but never show another query's/subject's results as a placeholder.
 * Key shape: [kind, term, page, ...rest] — compare everything except the page.
 */
const keepWhilePaging = (
  prev: SearchResponse | undefined,
  prevQuery: { queryKey: readonly unknown[] } | undefined,
  currentKey: readonly unknown[]
) => {
  if (!prev || !prevQuery) return undefined;
  const same = currentKey.every((part, i) => i === 2 || part === prevQuery.queryKey[i]);
  return same ? prev : undefined;
};

/** Don't retry client errors or rate limits; retry transient failures up to `max` times. */
const retryTransient =
  (max: number) =>
  (failureCount: number, error: unknown) => {
    if (error instanceof ApiError && [400, 404, 429].includes(error.status)) return false;
    return failureCount < max;
  };

export function useBookSearch(query: string, page: number = 1, provider: SearchProvider = 'all') {
  const q = query.trim();
  const queryKey = ['search', q, page, provider] as const;
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => searchBooks(q, page, provider, signal),
    enabled: q.length > 0,
    staleTime: 5 * MINUTE,
    placeholderData: (prev, prevQuery) => keepWhilePaging(prev, prevQuery, queryKey),
    retry: retryTransient(2),
  });
}

export function useSubjectBooks(subject?: string, page: number = 1) {
  const clean = subject?.trim();
  const queryKey = ['subject', clean, page] as const;
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => getSubjectBooks(clean as string, page, signal),
    enabled: Boolean(clean),
    // Catalog rows change slowly; the BFF caches them for an hour too.
    staleTime: 30 * MINUTE,
    gcTime: 60 * MINUTE,
    placeholderData: (prev, prevQuery) => keepWhilePaging(prev, prevQuery, queryKey),
    retry: retryTransient(2),
  });
}

export function useBookDetail(key?: string) {
  return useQuery({
    queryKey: ['book', key],
    queryFn: ({ signal }) => getBookDetail(key as string, signal),
    enabled: Boolean(key?.trim()),
    staleTime: 30 * MINUTE,
    retry: retryTransient(1),
  });
}
