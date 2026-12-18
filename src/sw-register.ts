/** Registers the service worker (production only) and reports when an update is waiting. */
export function registerSW(onUpdate: (apply: () => void) => void): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  const offer = (worker: ServiceWorker) => onUpdate(() => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    worker.postMessage('SKIP_WAITING');
  });
  // Only an update if a worker already controls the page (not the first install).
  const isUpdate = () => !!navigator.serviceWorker.controller;
  const watch = (w: ServiceWorker | null) => {
    w?.addEventListener('statechange', () => { if (w.state === 'installed' && isUpdate()) offer(w); });
  };

  const start = async () => {
    const reg = await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js');
    if (reg.waiting && isUpdate()) offer(reg.waiting);
    else watch(reg.installing); // update may have been found before register() resolved
    reg.addEventListener('updatefound', () => watch(reg.installing));
    // An installed iPhone app is usually resumed, not relaunched, so the browser's own check on page
    // load rarely runs: look for a new version whenever the app comes back to the foreground.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void reg.update().catch(() => undefined);
    });
  };
  // Called from a React effect, which may run after 'load' has already fired.
  if (document.readyState === 'complete') void start();
  else window.addEventListener('load', () => void start(), { once: true });
}
