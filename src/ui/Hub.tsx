import { useEffect, useState } from 'react';
import { progress, timeSoFar, type Game } from '../game/game';
import { newestWinIds, ringProgress, starsFromHistory, starsToAnimate, type Star } from '../game/sky';
import { listHistory, listSaved } from '../storage/repo';
import { LEVEL_LABEL, SIZE_NAME, skyCountLine } from './copy';
import { formatTime } from './format';
import type { Go } from './route';
import { cacheHome, cachedHome } from './screenCache';
import { StarLayers } from './StarLayers';
import { useStore } from './store';
import './home.css';

/** The Sky: a progress ring of relit stars, your unfinished chart, and the way into Open Sky. */
export function Home({ go }: { go: Go }) {
  const { kv, persistent, settings, setSettings } = useStore();
  // Start from the last-known data so the first frame already shows the Continue card (view transitions).
  const [saved, setSaved] = useState<Game[]>(() => cachedHome()?.saved ?? []);
  const [stars, setStars] = useState<Star[] | null>(() => cachedHome()?.stars ?? null);
  const [fresh, setFresh] = useState<string[]>([]);

  useEffect(() => {
    void Promise.all([listSaved(kv), listHistory(kv)]).then(([savedNow, history]) => {
      const all = starsFromHistory(history);
      setSaved(savedNow);
      setStars(all);
      cacheHome({ saved: savedNow, stars: all });
      setFresh(newestWinIds(history, starsToAnimate(all.length, settings.lastSkyStarCount)));
      if (settings.lastSkyStarCount !== all.length) setSettings({ ...settings, lastSkyStarCount: all.length });
    });
    // Load once per visit; settings changes made here must not reload history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kv]);

  const latest = saved[0];
  const count = stars?.length ?? null;
  const ring = ringProgress(count ?? 0);

  return (
    <>
      <StarLayers stars={stars ?? []} fresh={fresh} />
      <main className="screen home">
        <header className="home-head rise">
          <div className="eyebrow">The Quiet Observatory</div>
          <h1 className="title">Sudoku <span className="grad-text">Mind</span></h1>
        </header>

        <section className="ring-wrap rise" aria-label={count === null ? 'Loading your sky' : skyCountLine(count)}>
          <div className="ring" style={{ ['--fill' as string]: `${ring.fraction * 100}%` }}>
            <div className="ring-orbit" aria-hidden="true"><span /></div>
            <div className="ring-core">
              <b>{count ?? ' '}</b>
              <small>stars relit</small>
            </div>
          </div>
          <p className="ring-caption">
            {count === null ? ' ' : count === 0 ? skyCountLine(0) : `${ring.remaining} to ${ring.next}`}
          </p>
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
