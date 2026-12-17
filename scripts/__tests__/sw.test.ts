import { renderServiceWorker } from '../../vite-plugin-sw';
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
