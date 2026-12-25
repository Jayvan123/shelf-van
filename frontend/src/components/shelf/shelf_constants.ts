import type { ReadingStatus } from '../../types/index.ts';

/** A status tab on the shelf page, or 'all' for no filtering. */
export type ShelfFilter = ReadingStatus | 'all';

/** Tabs shown in the shelf filter bar, in display order. */
export const STATUS_TABS: Array<{ id: ShelfFilter; label: string }> = [
  { id: 'all', label: 'All Books' },
  { id: 'reading', label: 'Currently Reading' },
  { id: 'want_to_read', label: 'Want to Read' },
  { id: 'completed', label: 'Completed' },
];

/** How many book spines fit on one wooden shelf in the bookshelf view. */
export const BOOKS_PER_SHELF = 6;
