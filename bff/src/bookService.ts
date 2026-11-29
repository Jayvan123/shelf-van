import { fetchFromOpenLibrary } from './client.js';
import { extractCleanKey, normalizeBookDetail } from './normalizers.js';
import type { BookDetail } from './types.js';

type Raw = Record<string, unknown>;

/** Internet Archive id of an edition, across the several shapes Open Library uses. */
function getIaId(e: Raw): string {
  if (typeof e.ocaid === 'string' && e.ocaid.trim()) return e.ocaid.trim();
  if (Array.isArray(e.ia) && typeof e.ia[0] === 'string') return e.ia[0].trim();
  if (typeof e.ia === 'string' && e.ia.trim()) return e.ia.trim();
  if (Array.isArray(e.ia_loaded_id) && e.ia_loaded_id.length > 0) return String(e.ia_loaded_id[0]).trim();
  return '';
}

/** Open scans are fully readable in an iframe; bwb_/daisy_/…0000 ids are lending-locked. */
function isOpenScan(id: string): boolean {
  if (!id) return false;
  const lower = id.toLowerCase();
  return !lower.startsWith('bwb_') && !lower.startsWith('daisy_') && !lower.includes('0000');
}

/** Pick the best edition: open scan > any scan > first. */
function pickEdition(entries: Raw[]): Raw | null {
  return (
    entries.find((e) => isOpenScan(getIaId(e))) ||
    entries.find((e) => Boolean(getIaId(e))) ||
    entries[0] ||
    null
  );
}

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null; // non-critical enrichment
  }
}

async function fetchEditions(workKey: string): Promise<Raw[]> {
  const res = await safe(
    fetchFromOpenLibrary<{ entries?: Raw[] }>(`/works/${workKey}/editions.json?limit=25`)
  );
  return Array.isArray(res?.entries) ? res.entries : [];
}

async function resolveAuthors(workData: Raw): Promise<string[]> {
  if (!Array.isArray(workData.authors)) return [];
  const names = await Promise.all(
    workData.authors.slice(0, 3).map(async (a: unknown) => {
      const authKey = (a as { author?: { key?: string } })?.author?.key;
      if (!authKey) return null;
      const data = await safe(fetchFromOpenLibrary<{ name?: string }>(`${authKey}.json`));
      return data?.name || null;
    })
  );
  return names.filter((n): n is string => typeof n === 'string');
}

async function fallbackIaFromSearch(workKey: string): Promise<string | undefined> {
  const res = await safe(
    fetchFromOpenLibrary<{ docs?: Array<{ ia?: string[] | string }> }>(
      `/search.json?q=key:/works/${workKey}&fields=ia&limit=5`
    )
  );
  let first: string | undefined;
  for (const doc of res?.docs || []) {
    const list = Array.isArray(doc.ia) ? doc.ia : doc.ia ? [doc.ia] : [];
    const open = list.find(isOpenScan);
    if (open) return open;
    first ??= list[0];
  }
  return first;
}

async function loadEditionBook(key: string): Promise<BookDetail> {
  const edition = await fetchFromOpenLibrary<Raw>(`/books/${key}.json`);
  let workData: Raw = edition;
  let topEdition: Raw = edition;

  const workKey = Array.isArray(edition.works)
    ? extractCleanKey((edition.works[0] as { key?: string })?.key || '')
    : '';

  if (workKey) {
    const needsBetterScan = (() => {
      const id = getIaId(edition);
      return !id || !isOpenScan(id);
    })();
    // Work data and (when needed) sibling editions are independent: fetch together.
    const [parent, entries] = await Promise.all([
      safe(fetchFromOpenLibrary<Raw>(`/works/${workKey}.json`)),
      needsBetterScan ? fetchEditions(workKey) : Promise.resolve([] as Raw[]),
    ]);
    if (parent) workData = { ...edition, ...parent };
    const open = entries.find((e) => isOpenScan(getIaId(e)));
    if (open) topEdition = open;
  }

  return normalizeBookDetail(workData, key, topEdition, []);
}

async function loadWorkBook(key: string): Promise<BookDetail> {
  // Work + editions don't depend on each other. Only the work is mandatory.
  const [workData, entries] = await Promise.all([
    fetchFromOpenLibrary<Raw>(`/works/${key}.json`),
    fetchEditions(key),
  ]);
  const topEdition = pickEdition(entries);

  // Authors and the IA search fallback are independent of each other too.
  const needsIaFallback = !getIaId(topEdition || {});
  const [authorNames, iaFallback] = await Promise.all([
    resolveAuthors(workData),
    needsIaFallback ? fallbackIaFromSearch(key) : Promise.resolve(undefined),
  ]);

  return normalizeBookDetail(workData, key, topEdition, authorNames, iaFallback);
}

export function loadOpenLibraryBook(cleanKey: string): Promise<BookDetail> {
  return cleanKey.toUpperCase().endsWith('M') ? loadEditionBook(cleanKey) : loadWorkBook(cleanKey);
}
