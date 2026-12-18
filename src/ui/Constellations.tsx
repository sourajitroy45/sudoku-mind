import { useEffect, useState } from 'react';
import { LESSONS } from '../content/lessons';
import type { Game } from '../game/game';
import { lessonStatus, litLessons, nextLessonId, suggestedLevel } from '../game/lessons';
import { listHistory, listSaved } from '../storage/repo';
import { ConstellationArt } from './ConstellationArt';
import { suggestionLine } from './copy';
import type { Go } from './route';
import { useStore } from './store';
import './constellations.css';

/** The chapter map: twelve constellations, one per instrument Orrin teaches. */
export function Constellations({ go }: { go: Go }) {
  const { kv, settings } = useStore();
  const [games, setGames] = useState<{ history: Game[]; all: Game[] } | null>(null);
  useEffect(() => {
    let live = true;
    void Promise.all([listHistory(kv), listSaved(kv)]).then(([history, saved]) => { if (live) setGames({ history, all: [...history, ...saved] }); });
    return () => { live = false; };
  }, [kv]);

  const lit = litLessons(games?.history ?? []);
  const next = games ? nextLessonId(lit) : null;
  const suggestion = suggestedLevel(lit);

  return (
    <main className="screen constellations">
      <header className="hud">
        <button className="hud-back" onClick={() => go({ name: 'home' })} aria-label="Back to The Sky">◀</button>
        <h1 className="hud-title">Constellations</h1>
        <span className="hud-id cons-count" aria-label={`${lit.size} of 12 lit`}>{lit.size}/12</span>
      </header>
      <p className="cons-intro">{suggestion ? suggestionLine(suggestion) : 'Each constellation is one of Orrin\'s instruments. Light them in any order.'}</p>
      <ol className="cons-list">
        {LESSONS.map(l => {
          const st = lessonStatus(l.id, games?.all ?? [], settings.lessonsLearned);
          const status = st.lit ? '✦ Lit' : next === l.id ? 'Next' : st.practiceWon > 0 ? `${st.practiceWon} of 4` : st.learned ? 'Learned' : '';
          return (
            <li key={l.id}>
              <button className={`glass cons-item ${st.lit ? 'lit' : ''} ${next === l.id ? 'next' : ''}`} onClick={() => go({ name: 'lesson', id: l.id })}>
                <ConstellationArt n={l.n} lit={st.lit} />
                <span className="cons-body">
                  <span className="cons-name">{l.name}</span>
                  <span className="cons-teaches">{l.n} · {l.teaches}</span>
                </span>
                {status && <span className="cons-status">{status}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
