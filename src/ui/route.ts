import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { runTransition } from './motion';

export type Route =
  | { name: 'home' }
  | { name: 'play' }
  | { name: 'game'; id: string }
  | { name: 'saved' }
  | { name: 'settings' }
  | { name: 'prologue' }
  | { name: 'constellations' }
  | { name: 'lesson'; id: string }
  | { name: 'learn'; id: string };

/** Unknown hashes go Home; v0.1's '#/arcade/EASY' (old home-screen links) goes to Play. */
export function parseHash(hash: string): Route {
  if (hash === '#/play' || hash === '#/arcade/EASY') return { name: 'play' };
  if (hash === '#/saved') return { name: 'saved' };
  if (hash === '#/settings') return { name: 'settings' };
  if (hash === '#/prologue') return { name: 'prologue' };
  if (hash === '#/constellations') return { name: 'constellations' };
  const lesson = /^#\/(lesson|learn)\/(\w+)$/.exec(hash);
  if (lesson) return { name: lesson[1] as 'lesson' | 'learn', id: lesson[2] };
  const game = /^#\/game\/([\w-]+)$/.exec(hash);
  if (game) return { name: 'game', id: game[1] };
  return { name: 'home' };
}

export function toHash(r: Route): string {
  if (r.name === 'game' || r.name === 'lesson' || r.name === 'learn') return `#/${r.name}/${r.id}`;
  return r.name === 'home' ? '#/' : `#/${r.name}`;
}

export type Go = (r: Route) => void;

export function useRoute(): [Route, Go] {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // Navigate inside a view transition: React must render the new screen synchronously in the callback.
  const go: Go = (r: Route) => runTransition(() => {
    location.hash = toHash(r);
    flushSync(() => setRoute(r));
  });
  return [route, go];
}
