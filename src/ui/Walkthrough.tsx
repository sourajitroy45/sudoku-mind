import { useEffect, useMemo, useState } from 'react';
import { lessonById, loadLessonData, type LessonData } from '../content/lessons';
import { symbolOf } from '../engine/geometry';
import { regionName } from '../game/hints';
import { Board } from './Board';
import { demoGame, walkthroughCards, type Mark } from './lessonView';
import type { Go } from './route';
import { useStore } from './store';
import './lessons.css';

/** Learn: Orrin walks through the technique on a real board, then the player makes the move. */
export function Walkthrough({ id, go }: { id: string; go: Go }) {
  const { settings, setSettings, sound } = useStore();
  const lesson = lessonById(id);
  const [data, setData] = useState<LessonData | null>(null);
  const [failed, setFailed] = useState(false);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [solved, setSolved] = useState<Mark | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'good' | 'warn' } | null>(null);

  useEffect(() => {
    let live = true;
    loadLessonData().then(all => { if (live) setData(all[id] ?? null); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [id]);

  const cards = useMemo(() => (lesson && data ? walkthroughCards(lesson, data) : []), [lesson, data]);
  if (!lesson) {
    return <main className="screen center"><p className="title-serif loading">No such constellation.</p>
      <button className="btn ghost" onClick={() => go({ name: 'constellations' })}>Constellations</button></main>;
  }
  if (!data || cards.length === 0) {
    return <main className="screen center"><p className="title-serif loading">{failed ? 'This lesson could not load. Check your connection and try again.' : 'Orrin is setting out the chart…'}</p></main>;
  }

  const card = cards[i];
  const last = i === cards.length - 1;
  const turn = card.turn;
  const placed = turn ? solved : card.placed;
  const game = { ...demoGame(card.demo, placed, card.notes, card.struck), selected: turn ? (solved?.cell ?? pick) : null };
  const digits = Array.from({ length: card.demo.size }, (_, k) => k + 1);
  const turnRegion = turn ? regionName(card.demo.size, card.demo.steps[card.demo.steps.length - 1].focusRegion) : '';

  const move = (to: number) => {
    sound.play('tap');
    setI(to); setPick(null); setFeedback(null);
  };
  const finish = () => {
    if (!settings.lessonsLearned.includes(id)) setSettings({ ...settings, lessonsLearned: [...settings.lessonsLearned, id] });
    go({ name: 'lesson', id });
  };
  const tryDigit = (d: number) => {
    if (!turn || solved) return;
    if (pick === null) { setFeedback({ text: 'Tap a cell first.', tone: 'warn' }); sound.play('tap'); return; }
    if (turn.accept.some(m => m.cell === pick && m.digit === d)) {
      setSolved({ cell: pick, digit: d });
      setFeedback({ text: 'Well charted.', tone: 'good' });
      sound.play('correct');
    } else {
      setFeedback({ text: `Not quite — look again at ${turnRegion}.`, tone: 'warn' });
      sound.play('conflict');
    }
  };

  return (
    <main className={`screen learn size-${card.demo.size}`} style={{ ['--pad-rows' as string]: card.demo.size === 6 ? 1 : 2 }}>
      <header className="hud">
        <button className="hud-back" onClick={() => go({ name: 'lesson', id })} aria-label={`Back to ${lesson.name}`}>◀</button>
        <span className="hud-title">{lesson.name} · Learn</span>
        <span className="learn-count" aria-label={`Card ${i + 1} of ${cards.length}`}>{i + 1}/{cards.length}</span>
      </header>

      <Board
        game={game}
        wrong={[]}
        flash={[]}
        highlightPeers={false}
        highlightMatching={false}
        armed={null}
        twinkle={placed?.cell ?? null}
        shake={null}
        showSolution={false}
        hintRegion={card.region}
        hintEvidence={card.evidence}
        float={null}
        onSelect={cell => { if (turn && !solved) { setPick(cell); setFeedback(null); sound.play('tap'); } }}
        struck={card.struck}
        only={turn && !solved ? turn.only : undefined}
      />

      <section key={i} className="glass learn-card" aria-live="polite">
        <div className="learn-card-head">
          <p className="learn-title">{card.title}</p>
          <span className="learn-dots" aria-hidden="true">{cards.map((_, k) => <i key={k} className={k === i ? 'on' : k < i ? 'done' : ''} />)}</span>
        </div>
        <p className="learn-text">{card.text}</p>
        {feedback && <p className={`learn-feedback ${feedback.tone}`}>{feedback.text}</p>}
      </section>

      {turn && !solved ? (
        <div className="learn-digits" style={{ gridTemplateColumns: `repeat(${card.demo.size === 6 ? 6 : 5}, 1fr)` }}>
          {digits.map(d => (
            <button key={d} type="button" className="glass pad-key" onClick={() => tryDigit(d)} aria-label={`Place ${symbolOf(d)}`}>{symbolOf(d)}</button>
          ))}
        </div>
      ) : (
        <nav className="learn-nav">
          <button type="button" className="btn ghost" onClick={() => move(i - 1)} disabled={i === 0}>Back</button>
          {last
            ? <button type="button" className="btn" onClick={finish}>Finish</button>
            : <button type="button" className="btn" onClick={() => move(i + 1)}>Next</button>}
        </nav>
      )}
    </main>
  );
}
