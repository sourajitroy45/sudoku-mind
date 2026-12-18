import { useEffect, useRef } from 'react';
import { TRIVIA_CATEGORIES, type TriviaQuestion } from '../game/trivia';
import { LAST_LIGHT, type LastLightView } from './lastLightView';
import './lastlight.css';

export type LastLightResult = { correct: boolean; picked: number; question: TriviaQuestion };

type Props = {
  view: LastLightView;
  result: LastLightResult | null;
  onChoose(category: string): void;
  onAnswer(question: TriviaQuestion, picked: number): void;
  onDecline(): void;
  onDone(): void;
};

/** Out of lives: one question, once per game, for one more life. */
export function LastLight({ view, result, onChoose, onAnswer, onDecline, onDone }: Props) {
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (result) done.current?.focus(); }, [result]);
  const question = result?.question ?? (view.stage === 'asking' ? view.question : null);

  return (
    <div className="lastlight" role="dialog" aria-modal="true" aria-label={LAST_LIGHT.title}>
      <div className={`ll-flame ${result ? (result.correct ? 'kindled' : 'out') : ''}`} aria-hidden="true"><span /></div>
      <p className="ll-eyebrow">{LAST_LIGHT.title}</p>

      {!question && (
        <>
          <p className="ll-line">{LAST_LIGHT.line}</p>
          <p className="ll-label">{LAST_LIGHT.choose}</p>
          <div className="ll-chips">
            {TRIVIA_CATEGORIES.map(c => (
              <button key={c} type="button" className="glass ll-chip" disabled={view.stage === 'loading'} onClick={() => onChoose(c)}>{c}</button>
            ))}
          </div>
          <button type="button" className="ll-decline" onClick={onDecline}>{LAST_LIGHT.decline}</button>
        </>
      )}

      {question && (
        <>
          <p className="ll-label">{question.category}</p>
          <p className="ll-question">{question.question}</p>
          <div className="ll-answers">
            {question.options.map((o, i) => {
              const mark = !result ? '' : i === question.answer ? 'right' : i === result.picked ? 'wrong' : 'faded';
              return (
                <button key={o} type="button" className={`glass ll-answer ${mark}`} disabled={!!result}
                  aria-pressed={result ? i === result.picked : undefined} onClick={() => onAnswer(question, i)}>{o}</button>
              );
            })}
          </div>
          {!result && <button type="button" className="ll-decline" onClick={onDecline}>{LAST_LIGHT.decline}</button>}
        </>
      )}

      {result && (
        <div className="ll-result" role="status">
          <p className={`ll-verdict ${result.correct ? 'right' : 'wrong'}`}>{result.correct ? LAST_LIGHT.right : LAST_LIGHT.wrong}</p>
          <p className="ll-fact">{result.question.fact}</p>
          <button ref={done} type="button" className={`btn ${result.correct ? '' : 'ghost'}`} onClick={onDone}>
            {result.correct ? LAST_LIGHT.back : LAST_LIGHT.see}
          </button>
        </div>
      )}
    </div>
  );
}
