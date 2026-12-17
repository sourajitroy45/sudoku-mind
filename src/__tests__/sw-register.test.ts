import { registerSW } from '../sw-register';

test('registers even when the load event already fired', async () => {
  vi.stubEnv('PROD', true);
  const register = vi.fn().mockResolvedValue({ waiting: null, addEventListener: vi.fn() });
  vi.stubGlobal('navigator', { serviceWorker: { register, controller: null, addEventListener: vi.fn() } });
  vi.stubGlobal('document', { readyState: 'complete' });
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  registerSW(() => {});
  await Promise.resolve();
  expect(register).toHaveBeenCalledWith(expect.stringMatching(/sw\.js$/));
  vi.unstubAllGlobals(); vi.unstubAllEnvs();
});

test('offers an update found before registration resolved', async () => {
  vi.stubEnv('PROD', true);
  const listeners: Record<string, () => void> = {};
  const installing = { state: 'installing', postMessage: vi.fn(), addEventListener: (t: string, f: () => void) => { listeners[t] = f; } };
  const register = vi.fn().mockResolvedValue({ waiting: null, installing, addEventListener: vi.fn() });
  vi.stubGlobal('navigator', { serviceWorker: { register, controller: {}, addEventListener: vi.fn() } });
  vi.stubGlobal('document', { readyState: 'complete' });
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  const onUpdate = vi.fn();
  registerSW(onUpdate);
  await Promise.resolve(); await Promise.resolve();
  installing.state = 'installed'; listeners.statechange?.();
  expect(onUpdate).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals(); vi.unstubAllEnvs();
});
