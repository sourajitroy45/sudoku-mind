import type { KV, StoreName } from './kv';

const STORES: StoreName[] = ['settings', 'saved', 'history', 'played'];
const VERSION = 1;

/** Versioned upgrades: add a case per new version, never edit an old one. */
function upgrade(db: IDBDatabase, oldVersion: number): void {
  if (oldVersion < 1) for (const s of STORES) db.createObjectStore(s);
}

const done = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

export function openIdbKV(name = 'sudoku-mind'): Promise<KV> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name, VERSION);
    open.onupgradeneeded = e => upgrade(open.result, e.oldVersion);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      // A newer version of the app (in another tab) is upgrading the database: let it.
      db.onversionchange = () => db.close();
      const store = (s: StoreName, mode: IDBTransactionMode) => db.transaction(s, mode).objectStore(s);
      resolve({
        get: <T>(s: StoreName, key: string) => done(store(s, 'readonly').get(key)) as Promise<T | undefined>,
        put: async <T>(s: StoreName, key: string, v: T) => { await done(store(s, 'readwrite').put(v, key)); },
        del: async (s: StoreName, key: string) => { await done(store(s, 'readwrite').delete(key)); },
        all: <T>(s: StoreName) => done(store(s, 'readonly').getAll()) as Promise<T[]>,
      });
    };
  });
}
