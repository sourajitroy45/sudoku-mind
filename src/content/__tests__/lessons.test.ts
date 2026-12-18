import data from '../lessons.json';
import { LESSONS, type LessonData } from '../lessons';
import { geometry } from '../../engine/geometry';
import { computeCandidates, parseGrid } from '../../engine/grid';
import { applyStep, humanSolve } from '../../engine/solver';
import { TECHNIQUES, TECHNIQUE_ORDER } from '../../engine/techniques';
import type { SolverState, TechniqueId } from '../../engine/types';

const all = data as unknown as Record<string, LessonData>;
const upTo = (t: TechniqueId) => TECHNIQUE_ORDER.slice(0, TECHNIQUE_ORDER.indexOf(t) + 1);

test('twelve lessons in spec order with their boards', () => {
  expect(LESSONS.map(l => l.id)).toEqual(['rules', 'fullHouse', 'crosshair', 'ranger', 'loneStar', 'quill', 'twins', 'pointer', 'anchor', 'hiddenTwins', 'trident', 'wings']);
  expect(LESSONS.map(l => `${l.practiceSize}/${l.trialSize}`)).toEqual(['6/6', '6/9', '6/9', '6/9', ...Array(8).fill('9/9')]);
  for (const l of LESSONS) {
    const d = all[l.id];
    expect([l.id, d.practice.length]).toEqual([l.id, 10]);
    expect(d.practice.every(p => p.size === l.practiceSize) && d.trial.size === l.trialSize).toBe(true);
  }
});
test("every lesson chart needs the lesson's technique and nothing harder", () => {
  const ids = new Set<string>();
  for (const l of LESSONS) {
    for (const rec of [...all[l.id].practice, all[l.id].trial]) {
      const r = humanSolve(parseGrid(rec.puzzle), upTo(l.upTo));
      expect([rec.id, r.solved, l.techniques.includes(r.hardest!)]).toEqual([rec.id, true, true]);
      expect(rec.solution).toBe(r.final.join(''));
      ids.add(rec.id);
    }
  }
  expect(ids.size).toBe(12 * 11);
});
test("every demo shows the lesson's technique and ends in a placement", () => {
  for (const l of LESSONS) {
    const d = all[l.id];
    for (const demo of [...d.demos, d.turn]) {
      const first = demo.steps[0], last = demo.steps[demo.steps.length - 1];
      expect([l.id, l.techniques.includes(first.technique)]).toEqual([l.id, true]);
      expect(last.placement).toBeTruthy();
      const state: SolverState = { geo: geometry(demo.size), grid: parseGrid(demo.grid), cands: demo.notes };
      expect(TECHNIQUES[first.technique](state)).toContainEqual(first);
      if (demo.steps.length > 1) expect(TECHNIQUES[last.technique](applyStep(state, first))).toContainEqual(last);
    }
  }
});
test('the trident shows both triples', () => {
  expect(all.trident.demos.map(d => d.steps[0].technique).sort()).toEqual(['hiddenTriple', 'nakedTriple']);
});
test("elimination demos show the board's own candidates, so every note can be checked by eye", () => {
  for (const id of ['twins', 'pointer', 'anchor', 'hiddenTwins', 'trident', 'wings']) {
    const d = all[id];
    for (const demo of [...d.demos, d.turn]) {
      const grid = parseGrid(demo.grid), fresh = computeCandidates(grid);
      const mismatched = demo.notes.filter((m, i) => grid[i] === 0 && m !== fresh[i]).length;
      expect([id, demo.steps[0].technique, mismatched]).toEqual([id, demo.steps[0].technique, 0]);
    }
  }
});
