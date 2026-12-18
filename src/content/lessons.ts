import type { PuzzleRecord, Size, Step, TechniqueId } from '../engine/types';

/** One constellation: a technique Orrin teaches, with its boards and chapter opening. */
export type Lesson = {
  id: string;
  /** 1–12; also the index (n − 1) of its shape in CONSTELLATIONS. */
  n: number;
  name: string;
  /** What it teaches, in plain words. */
  teaches: string;
  /** The techniques its charts need (the hardest step of every chart is one of these). */
  techniques: TechniqueId[];
  /** The hardest technique its charts may use. */
  upTo: TechniqueId;
  practiceSize: Size;
  trialSize: Size;
  /** Orrin's two-line chapter opening. */
  opening: [string, string];
};

/**
 * A board state to teach from: the solver's grid and candidates (as notes), then the lesson's step.
 * Placing techniques: [that step]. Eliminating techniques: [that step, the placement it unlocks].
 */
export type Demo = { size: Size; grid: string; notes: number[]; steps: Step[] };

export type LessonData = { demos: Demo[]; turn: Demo; practice: PuzzleRecord[]; trial: PuzzleRecord };

export const LESSONS: Lesson[] = [
  { id: 'rules', n: 1, name: 'The Lattice', teaches: 'Rows, columns and boxes', techniques: ['fullHouse'], upTo: 'fullHouse', practiceSize: 6, trialSize: 6,
    opening: ['Every chart is a lattice of rows, columns and boxes.', 'Each one holds every number exactly once. That is the whole law.'] },
  { id: 'fullHouse', n: 2, name: 'The Last Lamp', teaches: 'Full house', techniques: ['fullHouse'], upTo: 'fullHouse', practiceSize: 6, trialSize: 9,
    opening: ['When a row, column or box has one empty cell left, only one number can light it.', 'Start there: it is the easiest proof of all.'] },
  { id: 'crosshair', n: 3, name: 'The Crosshair', teaches: 'Hidden single in a box', techniques: ['hiddenSingleBox'], upTo: 'hiddenSingleBox', practiceSize: 6, trialSize: 9,
    opening: ['Pick a number and sweep its rows and columns across a box, like crosshairs.', 'If only one cell in the box escapes them, the number lives there.'] },
  { id: 'ranger', n: 4, name: 'The Ranger', teaches: 'Hidden single in a row or column', techniques: ['hiddenSingleLine'], upTo: 'hiddenSingleLine', practiceSize: 6, trialSize: 9,
    opening: ['The same sweep works along a row or a column.', 'If a number fits in just one cell of a line, that cell is its home.'] },
  { id: 'loneStar', n: 5, name: 'The Lone Star', teaches: 'Naked single', techniques: ['nakedSingle'], upTo: 'nakedSingle', practiceSize: 9, trialSize: 9,
    opening: ['Sometimes a cell can see every number but one.', 'Count what its row, column and box already hold. The last one standing is the answer.'] },
  { id: 'quill', n: 6, name: 'The Quill', teaches: 'Notes', techniques: ['nakedSingle'], upTo: 'nakedSingle', practiceSize: 9, trialSize: 9,
    opening: ['When the easy proofs run dry, write the possibilities down.', 'Notes are the Keeper\'s pencil marks: the numbers a cell could still be.'] },
  { id: 'twins', n: 7, name: 'The Twins', teaches: 'Naked pair', techniques: ['nakedPair'], upTo: 'nakedPair', practiceSize: 9, trialSize: 9,
    opening: ['Two cells in one region that can only hold the same two numbers are twins.', 'Those numbers are spoken for, so the rest of the region can drop them.'] },
  { id: 'pointer', n: 8, name: 'The Pointer', teaches: 'Pointing pair', techniques: ['pointingPair'], upTo: 'pointingPair', practiceSize: 9, trialSize: 9,
    opening: ['If a number\'s only places in a box all sit on one line, the box points along it.', 'Outside the box, that line can\'t hold the number.'] },
  { id: 'anchor', n: 9, name: 'The Anchor', teaches: 'Box/line reduction', techniques: ['boxLineReduction'], upTo: 'boxLineReduction', practiceSize: 9, trialSize: 9,
    opening: ['Turn the pointer around: a line\'s only places for a number may sit in one box.', 'The number is anchored there, and the rest of that box can drop it.'] },
  { id: 'hiddenTwins', n: 10, name: 'The Hidden Twins', teaches: 'Hidden pair', techniques: ['hiddenPair'], upTo: 'hiddenPair', practiceSize: 9, trialSize: 9,
    opening: ['Two numbers that fit in only the same two cells of a region are hidden twins.', 'Those cells belong to them, so every other note in them can go.'] },
  { id: 'trident', n: 11, name: 'The Trident', teaches: 'Naked and hidden triples', techniques: ['nakedTriple', 'hiddenTriple'], upTo: 'hiddenTriple', practiceSize: 9, trialSize: 9,
    opening: ['Triples are twins with a third member: three cells, three numbers.', 'Plain or hidden, the same logic clears the rest of the region.'] },
  { id: 'wings', n: 12, name: 'The Wings', teaches: 'X-Wing', techniques: ['xWing'], upTo: 'xWing', practiceSize: 9, trialSize: 9,
    opening: ['In two rows a number fits in just two places, and those places share two columns.', 'It must take two opposite corners, so those columns drop it everywhere else.'] },
];

export const lessonById = (id: string): Lesson | undefined => LESSONS.find(l => l.id === id);

/** Lesson boards and charts are one lazily loaded chunk. */
export const loadLessonData = (): Promise<Record<string, LessonData>> =>
  import('./lessons.json').then(m => m.default as unknown as Record<string, LessonData>);
