import { EFFECTS, noteFreq, MUSIC_CHORDS, MUSIC_GAIN } from '../sound/patches';
import { createSoundEngine } from '../sound/engine';
test('effects are short and soft', () => {
  for (const [name, notes] of Object.entries(EFFECTS)) {
    expect([name, Math.max(...notes.map(n => n.start + n.dur)) <= 0.3]).toEqual([name, true]);
    expect([name, Math.max(...notes.map(n => n.gain)) <= 0.12]).toEqual([name, true]);
  }
});
test('tuning and calm chords', () => {
  expect(noteFreq('A4')).toBeCloseTo(440); expect(noteFreq('E6')).toBeCloseTo(1318.51, 1);
  expect(MUSIC_CHORDS).toHaveLength(4); expect(MUSIC_GAIN).toBeLessThanOrEqual(0.05);
});
test('engine is silent without AudioContext', () => {
  const e = createSoundEngine({ AudioContext: undefined });
  expect(() => { e.unlock(); e.play('win'); e.setMusic(true); e.setVolume(0.5); e.suspend(); e.resume(); }).not.toThrow();
});
