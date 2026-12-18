import data from '../../content/lessons.json';
import { lessonById, type LessonData } from '../../content/lessons';
import { geometry } from '../../engine/geometry';
import { demoGame, stepText, walkthroughCards } from '../lessonView';

const all = data as unknown as Record<string, LessonData>;
const cards = (id: string) => walkthroughCards(lessonById(id)!, all[id]);

test('a placing lesson walks look, why, result, your turn', () => {
  const c = cards('crosshair'), d = all.crosshair, step = d.demos[0].steps[0];
  const geo = geometry(d.demos[0].size);
  expect(c.map(x => x.title)).toEqual(['Look here', 'Why it works', 'The result', 'Your turn']);
  expect(c[0].region).toEqual(geo.cellsOf(step.focusRegion));
  expect(c[0].evidence).toEqual([]);
  expect(c[1].evidence.length).toBeGreaterThan(0);
  expect(c[2].placed).toEqual(step.placement);
  const turnStep = d.turn.steps.at(-1)!;
  expect(c[3].turn!.target).toEqual(turnStep.placement);
  expect(c[3].turn!.only).toEqual(geometry(d.turn.size).cellsOf(turnStep.focusRegion));
  expect(c[3].turn!.accept).toContainEqual(turnStep.placement);
  expect(c.every(x => !x.notes)).toBe(true);
});
test('an eliminating lesson strikes the eliminated notes and shows notes', () => {
  const c = cards('twins'), [elim, place] = all.twins.demos[0].steps;
  const result = c.find(x => x.title === 'The result')!;
  expect(result.struck).toEqual(elim.eliminations);
  expect(result.placed).toEqual(place.placement);
  expect(c.every(x => x.notes)).toBe(true);
});
test('rules walks a row, a column and a box', () => {
  const c = cards('rules'), geo = geometry(6);
  const kinds = c.slice(0, 3).map(x => geo.regions.find(r => {
    const cells = geo.cellsOf(r);
    return cells.length === x.region.length && cells.every(v => x.region.includes(v));
  })?.kind);
  expect(kinds).toEqual(['row', 'col', 'box']);
  expect(c.at(-1)!.turn).not.toBeNull();
});
test('trident shows both triples', () => {
  const titles = cards('trident').map(x => x.title).join(' | ');
  expect(titles).toContain('Naked triple');
  expect(titles).toContain('Hidden triple');
});
test('quill teaches notes before its turn', () => {
  const c = cards('quill');
  expect(c[0].notes).toBe(true);
  expect(c.at(-1)!.turn).not.toBeNull();
  expect(c.length).toBeGreaterThanOrEqual(4);
});
test('stepText for a naked pair names both cells and both numbers', () => {
  const demo = all.twins.demos[0], step = demo.steps[0];
  const text = stepText(step, demo);
  const digits = new Set<number>();
  for (const cell of step.evidenceCells) for (let d = 1; d <= 9; d++) if (demo.notes[cell] & (1 << d)) digits.add(d);
  const geo = geometry(demo.size);
  for (const cell of step.evidenceCells) {
    expect(text).toContain(String(geo.rowOf(cell) + 1));
    expect(text).toContain(String(geo.colOf(cell) + 1));
  }
  for (const d of digits) expect(text).toContain(String(d));
});
test('every lesson builds cards ending in a turn, and demo games are playing boards', () => {
  for (const id of Object.keys(all)) {
    const c = cards(id);
    expect([id, c.at(-1)!.turn !== null, c.filter(x => x.turn).length]).toEqual([id, true, 1]);
    for (const x of c) expect([id, x.text.length > 0 && !x.text.includes('undefined')]).toEqual([id, true]);
  }
  const g = demoGame(all.twins.demos[0], null);
  expect(g.status).toBe('playing');
  expect(g.notes).toEqual(all.twins.demos[0].notes);
});
test("placing a number on a demo board clears it from the notes around it, as the cards say", () => {
  for (const id of ['quill', 'twins']) {
    const demo = all[id].demos[0], place = demo.steps.at(-1)!.placement!;
    const g = demoGame(demo, place);
    const peersStillNoted = geometry(demo.size).peers[place.cell].filter(c => g.notes[c] & (1 << place.digit));
    expect([id, peersStillNoted]).toEqual([id, []]);
  }
});
