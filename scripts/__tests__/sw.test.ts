import { renderServiceWorker, cacheVersion } from '../../vite-plugin-sw';
test('precache list and versioned cache name', () => {
  const sw = renderServiceWorker(['assets/index-abc.js', 'index.html'], 'v123');
  expect(sw).toContain("'sudoku-mind-v123'");
  expect(sw).toContain('assets/index-abc.js');
  expect(sw).toMatch(/startsWith\('sudoku-mind-'\)/);
  expect(sw).toContain('SKIP_WAITING');
});
test('cache lookups ignore Vary (module scripts send Origin, precache requests do not)', () => {
  expect(renderServiceWorker(['index.html'], 'v1')).toMatch(/ignoreVary: true/);
});
test('precache bypasses the HTTP cache so a new version never stores a stale index.html', () => {
  expect(renderServiceWorker(['index.html'], 'v1')).toMatch(/new Request\(u, \{ cache: 'reload' \}\)/);
});
test('cache version changes when file contents change, even with the same file names', () => {
  const a = cacheVersion([['index.html', '<html>a'], ['icons/icon-192.png', new Uint8Array([1, 2, 3])]]);
  const b = cacheVersion([['index.html', '<html>b'], ['icons/icon-192.png', new Uint8Array([1, 2, 3])]]);
  const c = cacheVersion([['index.html', '<html>a'], ['icons/icon-192.png', new Uint8Array([1, 2, 4])]]);
  expect(new Set([a, b, c]).size).toBe(3);
  expect(cacheVersion([['icons/icon-192.png', new Uint8Array([1, 2, 3])], ['index.html', '<html>a']])).toBe(a); // order-independent
});
