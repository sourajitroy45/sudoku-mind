import { memoryKV, type KV } from '../kv';
import { resilientKV } from '../resilient';

/** A KV whose connection "drops": every call fails once `broken` is set. */
function flaky(): KV & { broken: boolean } {
  const inner = memoryKV();
  const k = { broken: false } as KV & { broken: boolean };
  const guard = <T>(f: () => Promise<T>) => (k.broken ? Promise.reject(new Error('connection lost')) : f());
  k.get = (s, key) => guard(() => inner.get(s, key));
  k.put = (s, key, v) => guard(() => inner.put(s, key, v));
  k.del = (s, key) => guard(() => inner.del(s, key));
  k.all = s => guard(() => inner.all(s));
  return k;
}

test('a failed write reopens the store once and retries', async () => {
  const first = flaky(); const second = memoryKV(); let opens = 0;
  const kv = resilientKV(first, async () => { opens++; return second; });
  first.broken = true;
  await kv.put('saved', 'g1', { id: 'g1' });
  expect(opens).toBe(1);
  expect(await second.get('saved', 'g1')).toEqual({ id: 'g1' });
});
test('if the reopened store fails too, the error reaches the caller', async () => {
  const a = flaky(), b = flaky(); a.broken = true; b.broken = true;
  const kv = resilientKV(a, async () => b);
  await expect(kv.put('saved', 'x', 1)).rejects.toThrow('connection lost');
});
