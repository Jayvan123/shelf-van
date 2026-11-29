import type { ReadingStatus } from '../../types/index.ts';

export type ShelfFilter = ReadingStatus | 'all';

export const STATUS_TABS: Array<{ id: ShelfFilter; label: string }> = [
  { id: 'all', label: 'All Books' },
  { id: 'reading', label: 'Currently Reading' },
  { id: 'want_to_read', label: 'Want to Read' },
  { id: 'completed', label: 'Completed' },
];

export const BOOKS_PER_SHELF = 6;
