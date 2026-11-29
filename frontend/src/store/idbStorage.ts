import type { StateStorage } from 'zustand/middleware';

/**
 * IndexedDB-backed storage for the persisted shelf: far larger quota than localStorage,
 * non-blocking, and less likely to be evicted. Falls back to localStorage when IndexedDB
 * is unavailable (some private modes) and migrates any legacy localStorage save on first read.
 */
const DB_NAME = 'shelfvan';
const STORE = 'kv';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => {
      dbPromise = null; // allow a later retry
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const req = run(db.transaction(STORE, mode).objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

const lsGet = (name: string): string | null => {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
};
const lsSet = (name: string, value: string) => {
  try {
    localStorage.setItem(name, value);
  } catch {
    // quota / blocked: nothing more we can do
  }
};
const lsRemove = (name: string) => {
  try {
    localStorage.removeItem(name);
  } catch {
    // ignore
  }
};

const channel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('shelfvan-shelf-sync') : null;

/** True while this tab is applying another tab's write, so we don't echo it back. */
let applyingRemote = false;

export const idbStorage: StateStorage = {
  async getItem(name) {
    try {
      const value = await tx<string | undefined>('readonly', (s) => s.get(name));
      if (typeof value === 'string') return value;
    } catch {
      return lsGet(name); // IndexedDB unusable: stay on localStorage
    }
    // Nothing in IndexedDB yet: migrate the legacy localStorage save (kept until the first write succeeds).
    return lsGet(name);
  },

  async setItem(name, value) {
    try {
      await tx('readwrite', (s) => s.put(value, name));
      lsRemove(name); // migrated; drop the legacy copy
      if (!applyingRemote) channel?.postMessage(name);
    } catch {
      lsSet(name, value);
    }
  },

  async removeItem(name) {
    try {
      await tx('readwrite', (s) => s.delete(name));
    } catch {
      // ignore
    }
    lsRemove(name);
  },
};

/** Keep tabs in sync: when another tab writes the shelf, rehydrate this tab's store. */
export function onRemoteShelfChange(rehydrate: () => Promise<void> | void) {
  if (!channel) return;
  channel.onmessage = async () => {
    applyingRemote = true;
    try {
      await rehydrate();
    } finally {
      applyingRemote = false;
    }
  };
}
