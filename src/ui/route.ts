import { useEffect, useState } from 'react';

export type Route = { name: 'hub' } | { name: 'arcade'; band: 'EASY' };

export function parseHash(hash: string): Route {
  if (hash === '#/arcade/EASY') return { name: 'arcade', band: 'EASY' };
  return { name: 'hub' };
}

function toHash(r: Route): string {
  return r.name === 'arcade' ? `#/arcade/${r.band}` : '#/';
}

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return [route, (r: Route) => { location.hash = toHash(r); }];
}
