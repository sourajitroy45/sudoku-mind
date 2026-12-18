import { useEffect, useState } from 'react';
import { lessonById } from '../content/lessons';
import type { Game, LessonPart } from '../game/game';
import { lessonStatus, nextPracticeIndex, PRACTICE_SET } from '../game/lessons';
import { listHistory, listSaved } from '../storage/repo';
import { ConstellationArt } from './ConstellationArt';
import { LOAD_ERROR } from './copy';
import type { Go } from './route';
import { startLessonGame } from './startGame';
import { useStore } from './store';
import './constellations.css';

/** One constellation: Orrin's opening, then Learn, Practice and the Trial. */
export function LessonScreen({ id, go }: { id: string; go: Go }) {
  const { kv, settings, sound } = useStore();
  const lesson = lessonById(id);
  const [games, setGames] = useState<Game[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    void Promise.all([listHistory(kv), listSaved(kv)]).then(([history, saved]) => { if (live) setGames([...history, ...saved]); });
    return () => { live = false; };
  }, [kv]);

  if (!lesson) {
    return <main className="screen center"><p className="title-serif loading">No such constellation.</p>
      <button className="btn ghost" onClick={() => go({ name: 'constellations' })}>Constellations</button></main>;
  }
  const st = lessonStatus(id, games ?? [], settings.lessonsLearned);
  const openOf = (part: LessonPart) => (games ?? [])
    .filter(g => g.mode === 'lesson' && g.lesson?.id === id && g.lesson.part === part && g.status === 'playing')
    .sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
  const openPractice = openOf('practice'), openTrial = openOf('trial');
  const nextIndex = nextPracticeIndex(id, games ?? []);

  const start = async (part: LessonPart, index: number) => {
    if (busy) return;
    sound.play('tap');
    setBusy(true); setError(false);
    try {
      const g = await startLessonGame(kv, settings, id, part, index);
      go({ name: 'game', id: g.id });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };
  const open = (g: Game) => { sound.play('tap'); go({ name: 'game', id: g.id }); };
  const rec = (part: NonNullable<typeof st.next>) => (st.next === part ? 'rec' : '');

  return (
    <main className="screen lesson-screen">
      <header className="hud">
        <button className="hud-back" onClick={() => go({ name: 'constellations' })} aria-label="Back to Constellations">◀</button>
        <h1 className="hud-title">{lesson.name}</h1>
        <span className="hud-id" />
      </header>
      <ConstellationArt n={lesson.n} lit={st.lit} className="lesson-art" />
      <p className="lesson-teaches">{lesson.n} · {lesson.teaches}{st.lit ? ' · ✦ Lit' : ''}</p>
      <p className="lesson-opening">{lesson.opening[0]} {lesson.opening[1]}<span className="lesson-cite">Orrin</span></p>

      <div className="lesson-parts">
        <button className={`glass part ${rec('learn')} ${st.learned ? 'done' : ''}`} onClick={() => { sound.play('tap'); go({ name: 'learn', id }); }}>
          <span className="part-n">1</span>
          <span className="part-body"><span className="part-title">Learn</span>
            <span className="part-sub">{st.learned ? 'Walk through it again' : 'Orrin shows it on a real chart'}</span></span>
          <span className="part-mark" aria-hidden="true">{st.learned ? '✓' : '›'}</span>
        </button>
        <button className={`glass part ${rec('practice')} ${st.practiceWon >= PRACTICE_SET ? 'done' : ''}`} disabled={busy || !games}
          onClick={() => (openPractice ? open(openPractice) : start('practice', nextIndex))}>
          <span className="part-n">2</span>
          <span className="part-body"><span className="part-title">{st.practiceWon >= PRACTICE_SET ? 'Practice more' : `Practice · ${st.practiceWon} of ${PRACTICE_SET}`}</span>
            <span className="part-sub">{openPractice ? `Continue chart ${openPractice.lesson!.index + 1}` : `Start chart ${nextIndex + 1}. Hints are always on.`}</span></span>
          <span className="part-mark" aria-hidden="true">{st.practiceWon >= PRACTICE_SET ? '✓' : '›'}</span>
        </button>
        <button className={`glass part ${rec('trial')} ${st.lit ? 'done' : ''}`} disabled={busy || !games}
          onClick={() => (openTrial ? open(openTrial) : start('trial', 0))}>
          <span className="part-n">3</span>
          <span className="part-body"><span className="part-title">{st.lit ? 'Trial · play it again' : 'Trial · the guardian chart'}</span>
            <span className="part-sub">{openTrial ? 'Continue the trial' : 'Reveal is closed. Prove every number to light it.'}</span></span>
          <span className="part-mark" aria-hidden="true">{st.lit ? '✦' : '›'}</span>
        </button>
      </div>
      {error && <p className="load-error" role="alert">{LOAD_ERROR}</p>}
    </main>
  );
}
