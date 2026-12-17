export type StoreName = 'settings' | 'saved' | 'history' | 'played';

/** The small key-value interface the app stores everything through. */
export type KV = {
  get<T>(s: StoreName, key: string): Promise<T | undefined>;
  put<T>(s: StoreName, key: string, v: T): Promise<void>;
  del(s: StoreName, key: string): Promise<void>;
  all<T>(s: StoreName): Promise<T[]>;
};

/** In-memory KV for tests. Stores and returns copies, like IndexedDB's structured clone. */
export function memoryKV(): KV {
  const stores = new Map<StoreName, Map<string, unknown>>();
  const store = (s: StoreName) => {
    let m = stores.get(s);
    if (!m) { m = new Map(); stores.set(s, m); }
    return m;
  };
  return {
    async get<T>(s: StoreName, key: string) {
      const v = store(s).get(key);
      return v === undefined ? undefined : (structuredClone(v) as T);
    },
    async put<T>(s: StoreName, key: string, v: T) { store(s).set(key, structuredClone(v)); },
    async del(s: StoreName, key: string) { store(s).delete(key); },
    async all<T>(s: StoreName) { return [...store(s).values()].map(v => structuredClone(v) as T); },
  };
}
