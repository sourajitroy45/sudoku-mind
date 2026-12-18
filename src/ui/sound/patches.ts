/** Sound recipes: tiny synthesized tones, soft and short. Times are in seconds. */

export type SoundName = 'tap' | 'correct' | 'streak' | 'conflict' | 'hint' | 'win' | 'levelUp' | 'star';
export type Note = { freq: number; start: number; dur: number; gain: number; wave: OscillatorType };

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Equal-tempered frequency of a note name like "A4", "C#3" or "Bb2" (A4 = 440 Hz). */
export function noteFreq(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note ${name}`);
  const semi = SEMITONE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const midi = (Number(m[3]) + 1) * 12 + semi;
  return 440 * 2 ** ((midi - 69) / 12);
}

const n = (note: string, start: number, dur: number, gain: number, wave: OscillatorType = 'sine'): Note =>
  ({ freq: noteFreq(note), start, dur, gain, wave });

export const EFFECTS: Record<SoundName, Note[]> = {
  tap: [n('E6', 0, 0.05, 0.035)],
  correct: [n('E6', 0, 0.14, 0.07), n('B6', 0.07, 0.18, 0.055)],
  streak: [n('B5', 0, 0.12, 0.06), n('E6', 0.06, 0.12, 0.06), n('G#6', 0.12, 0.16, 0.055)],
  conflict: [n('A3', 0, 0.2, 0.09, 'triangle'), n('A2', 0, 0.22, 0.05)],
  hint: [n('A5', 0, 0.12, 0.04), n('E6', 0.08, 0.16, 0.04)],
  win: [n('E5', 0, 0.12, 0.07), n('G#5', 0.06, 0.12, 0.07), n('B5', 0.12, 0.12, 0.07), n('E6', 0.18, 0.12, 0.08)],
  levelUp: [n('E5', 0, 0.12, 0.07), n('G#5', 0.06, 0.12, 0.07), n('B5', 0.12, 0.12, 0.07), n('E6', 0.18, 0.1, 0.08), n('B6', 0.2, 0.095, 0.05)],
  star: [n('E7', 0, 0.1, 0.03), n('B6', 0.05, 0.12, 0.03)],
};

/** Calm chords for the ambient pad: Emaj7, C#m7, Amaj7, Bsus2. */
export const MUSIC_CHORDS: string[][] = [
  ['E3', 'G#3', 'B3', 'D#4'],
  ['C#3', 'E3', 'G#3', 'B3'],
  ['A2', 'C#3', 'E3', 'G#3'],
  ['B2', 'C#3', 'F#3', 'B3'],
];
export const MUSIC_GAIN = 0.04;
/** Gain after the volume setting: the recipes stay soft relative to each other, and phone speakers still hear them. */
export const OUTPUT_GAIN = 2;
/** Seconds per chord and crossfade length. */
export const CHORD_SECONDS = 9;
export const CROSSFADE_SECONDS = 3;
