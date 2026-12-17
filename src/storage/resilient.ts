import type { KV, StoreName } from './kv';

/**
 * Wraps a KV so a failed call reopens the store once and retries. Browsers can drop an
 * IndexedDB connection (e.g. after the app is backgrounded); without this, every later save
 * would fail. If the retry fails too, the error reaches the caller.
 */
export function resilientKV(initial: KV, reopen: () => Promise<KV>): KV {
  let current = initial;
  let reopening: Promise<KV> | null = null;

  async function run<T>(op: (kv: KV) => Promise<T>): Promise<T> {
    const used = current;
    try {
      return await op(used);
    } catch {
      if (current === used) {
        reopening ??= reopen().then(kv => { current = kv; return kv; }).finally(() => { reopening = null; });
        await reopening;
      }
      return op(current);
    }
  }

  return {
    get: <T>(s: StoreName, key: string) => run(kv => kv.get<T>(s, key)),
    put: <T>(s: StoreName, key: string, v: T) => run(kv => kv.put<T>(s, key, v)),
    del: (s: StoreName, key: string) => run(kv => kv.del(s, key)),
    all: <T>(s: StoreName) => run(kv => kv.all<T>(s)),
  };
}
