import { useEffect, useRef, useState } from 'react';
import { isOpenSky, progress, timeSoFar, type Game } from '../game/game';
import { totalStarlight } from '../game/score';
import { newestWinIds, starsFromHistory, starsToAnimate, type Star } from '../game/sky';
import { LESSONS } from '../content/lessons';
import { litLessons } from '../game/lessons';
import './constellations.css';
import { listHistory, listSaved } from '../storage/repo';
import { LEVEL_LABEL, SIZE_NAME, constellationsTile, rankRing, skyCountLine } from './copy';
import { formatTime } from './format';
import type { Go } from './route';
import { cacheHome, cachedHome } from './screenCache';
import { StarLayers } from './StarLayers';
import { useStore } from './store';
import './home.css';

/** The Sky: a rank ring of Starlight, your relit stars, your unfinished chart, and the way into Open Sky. */
export function Home({ go }: { go: Go }) {
  const { kv, persistent, settings, setSettings, sound } = useStore();
  // Start from the last-known data so the first frame already shows the Continue card (view transitions).
  const [saved, setSaved] = useState<Game[]>(() => cachedHome()?.saved ?? []);
  const [stars, setStars] = useState<Star[] | null>(() => cachedHome()?.stars ?? null);
  const [fresh, setFresh] = useState<string[]>([]);
  /** Starlight across finished games and charts in progress. */
  const [total, setTotal] = useState<number | null>(() => cachedHome()?.total ?? null);
  /** Lessons whose constellation is lit. */
  const [lit, setLit] = useState<string[]>(() => cachedHome()?.lit ?? []);
  const starTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(starTimer.current), []);

  useEffect(() => {
    void Promise.all([listSaved(kv), listHistory(kv)]).then(([savedNow, history]) => {
      const all = starsFromHistory(history);
      const sum = totalStarlight([...history, ...savedNow]);
      setSaved(savedNow.filter(isOpenSky));
      setStars(all);
      setTotal(sum);
      const litNow = [...litLessons(history)];
      setLit(litNow);
      cacheHome({ saved: savedNow.filter(isOpenSky), stars: all, total: sum, lit: litNow });
      const freshIds = newestWinIds(history, starsToAnimate(all.length, settings.lastSkyStarCount));
      setFresh(freshIds);
      // A faint sparkle as new stars fade in (silent until audio is unlocked by a tap).
      if (freshIds.length > 0) starTimer.current = window.setTimeout(() => sound.play('star'), 250);
      if (settings.lastSkyStarCount !== all.length) setSettings({ ...settings, lastSkyStarCount: all.length });
    });
    // Load once per visit; settings changes made here must not reload history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kv]);

  const latest = saved[0];
  const count = stars?.length ?? null;
  const ring = rankRing(total ?? 0);
  const loaded = count !== null && total !== null;

  return (
    <>
      <StarLayers stars={stars ?? []} fresh={fresh} lit={LESSONS.filter(l => lit.includes(l.id)).map(l => l.n)} />
      <main className="screen home">
        <header className="home-head rise">
          <div className="eyebrow">The Quiet Observatory</div>
          <h1 className="title">Sudoku <span className="grad-text">Mind</span></h1>
        </header>

        <section className="ring-wrap rise"
          aria-label={loaded ? `${total.toLocaleString('en-US')} Starlight, ${ring.name}. ${ring.caption}. ${skyCountLine(count)}.` : 'Loading your sky'}>
          <div className="ring" style={{ ['--fill' as string]: `${loaded ? ring.fraction * 100 : 0}%` }}>
            <div className="ring-orbit" aria-hidden="true"><span /></div>
            <div className="ring-core" aria-hidden="true">
              <b className={(total ?? 0) >= 10000 ? 'long' : ''}>{loaded ? total.toLocaleString('en-US') : ' '}</b>
              <small>{loaded ? ring.name : ' '}</small>
            </div>
          </div>
          <p className="ring-caption" aria-hidden="true">{loaded ? ring.caption : ' '}</p>
          <p className="ring-stars" aria-hidden="true">{loaded ? `✦ ${skyCountLine(count)}` : ' '}</p>
        </section>

        <div className="home-actions">
          {!persistent && <p className="home-warn">This browser is blocking storage, so progress won't be saved.</p>}
          {latest && (
            <button className="glass continue rise" onClick={() => go({ name: 'game', id: latest.id })}>
              <span className="continue-tile">{latest.size}×{latest.size}</span>
              <span className="continue-body">
                <span className="continue-title">Continue · {SIZE_NAME[latest.size]} {LEVEL_LABEL[latest.level]}</span>
                <span className="continue-meta">{formatTime(timeSoFar(latest))} · {Math.round(progress(latest) * 100)}% charted</span>
                <span className="continue-bar"><i style={{ width: `${Math.round(progress(latest) * 100)}%` }} /></span>
              </span>
            </button>
          )}
          <button className="glass tile cons-tile rise" onClick={() => go({ name: 'constellations' })}>
            <span aria-hidden="true">✦</span> {constellationsTile(lit.length)}
          </button>
          <div className="home-tiles rise">
            {saved.length > 0 && <button className="glass tile" onClick={() => go({ name: 'saved' })}>Saved Charts ({saved.length})</button>}
            <button className="glass tile" onClick={() => go({ name: 'settings' })}>Settings</button>
          </div>
          <button className="btn open-sky rise" onClick={() => go({ name: 'play' })}>Open Sky</button>
          <footer className="home-foot">v{__APP_VERSION__}</footer>
        </div>
      </main>
    </>
  );
}
