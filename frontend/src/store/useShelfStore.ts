import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useSyncExternalStore } from 'react';
import { idbStorage, onRemoteShelfChange } from './idbStorage.ts';
import type { BookSummary, BookDetail, ReadingStatus, ShelfBook } from '../types/index.ts';

/** Shelf contents plus the actions that change them. Persisted to IndexedDB. */
interface ShelfState {
  books: ShelfBook[];
  addOrUpdateBook: (book: BookSummary | BookDetail, status: ReadingStatus) => void;
  removeBook: (key: string) => void;
  updateStatus: (key: string, status: ReadingStatus) => void;
  getBook: (key: string) => ShelfBook | undefined;
  importBooks: (newBooks: ShelfBook[]) => number;
  clearShelf: () => void;
}

export const useShelfStore = create<ShelfState>()(
  persist(
    (set, get) => ({
      books: [],

      // Adds a new book to the top of the shelf, or refreshes metadata + status of an existing one.
      addOrUpdateBook: (book, status) => {
        set((state) => {
          const existingIndex = state.books.findIndex((b) => b.key === book.key);
          if (existingIndex >= 0) {
            const updated = [...state.books];
            const current = updated[existingIndex];
            if (current) {
              updated[existingIndex] = {
                ...current,
                ...book,
                status,
              };
            }
            return { books: updated };
          }

          const newShelfBook: ShelfBook = {
            ...book,
            status,
            addedAt: new Date().toISOString(),
          };
          return { books: [newShelfBook, ...state.books] };
        });
      },

      // Removes the book with this key; unknown keys are a no-op.
      removeBook: (key) => {
        set((state) => ({
          books: state.books.filter((b) => b.key !== key),
        }));
      },

      // Changes only the reading status, leaving the rest of the entry untouched.
      updateStatus: (key, status) => {
        set((state) => ({
          books: state.books.map((b) => (b.key === key ? { ...b, status } : b)),
        }));
      },

      getBook: (key) => {
        return get().books.find((b) => b.key === key);
      },

      // Merges a backup into the shelf (existing keys are overwritten). Returns how many books were new.
      importBooks: (newBooks) => {
        let count = 0;
        set((state) => {
          const map = new Map<string, ShelfBook>();
          state.books.forEach((b) => map.set(b.key, b));
          newBooks.forEach((b) => {
            if (b && b.key && b.title) {
              if (!map.has(b.key)) count++;
              map.set(b.key, {
                ...b,
                status: b.status || 'want_to_read',
                addedAt: b.addedAt || new Date().toISOString(),
              });
            }
          });
          return { books: Array.from(map.values()) };
        });
        return count;
      },

      // Empties the whole shelf. Callers should confirm with the user first.
      clearShelf: () => {
        set({ books: [] });
      },
    }),
    {
      name: 'shelfvan_shelf',
      // Bump + add a migrate() when ShelfBook's shape changes, so old saves never crash the app.
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (state) => ({ books: state.books }),
    }
  )
);

// Multi-tab sync: another tab saved the shelf -> reload it here.
onRemoteShelfChange(() => useShelfStore.persist.rehydrate());

/** False until the async IndexedDB read finishes; use to avoid flashing an "empty shelf". */
export function useShelfHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useShelfStore.persist.onFinishHydration(cb),
    () => useShelfStore.persist.hasHydrated(),
    () => false
  );
}

