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

/** A minimal Web Audio stand-in that counts oscillators and can refuse resume() like a phone does. */
function fakeAudio(allowResume: () => boolean) {
  const made = { oscillators: 0 };
  const param = () => { const p = { value: 0, setValueAtTime: (v: number) => { p.value = v; return p; }, linearRampToValueAtTime: (v: number) => { p.value = v; return p; },
    exponentialRampToValueAtTime: () => p, setTargetAtTime: (v: number) => { p.value = v; return p; }, cancelScheduledValues: () => p }; return p; };
  const node = () => ({ connect: (n: unknown) => n, disconnect: () => {} });
  class Ctx {
    state = 'suspended'; currentTime = 0; destination = node();
    resume() { if (allowResume()) { this.state = 'running'; return Promise.resolve(); } return Promise.reject(new Error('not a gesture')); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    createGain() { return { ...node(), gain: param() }; }
    createOscillator() { made.oscillators++; return { ...node(), type: 'sine', frequency: param(), detune: param(), start: () => {}, stop: () => {} }; }
    createBiquadFilter() { return { ...node(), type: 'lowpass', frequency: param(), Q: param() }; }
  }
  return { AudioContext: Ctx as unknown as typeof AudioContext, made };
}
const flush = () => new Promise(r => setTimeout(r, 0));

test('a tap the browser does not count as a gesture is retried by the next sound', async () => {
  let allowed = false;
  const f = fakeAudio(() => allowed);
  const e = createSoundEngine({ AudioContext: f.AudioContext });
  e.unlock(); await flush();                 // e.g. a touch pointerdown: resume refused
  e.play('tap'); await flush();
  expect(f.made.oscillators).toBe(0);
  allowed = true;                            // the next real gesture
  e.play('tap'); await flush();
  expect(f.made.oscillators).toBeGreaterThan(0);
});
test('music adds no chords while the app is hidden', () => {
  vi.useFakeTimers();
  try {
    const f = fakeAudio(() => true);
    const e = createSoundEngine({ AudioContext: f.AudioContext });
    e.setMusic(true); e.unlock();
    const playing = f.made.oscillators;
    e.suspend();
    vi.advanceTimersByTime(60_000);
    expect(f.made.oscillators).toBe(playing);
    e.resume();
    vi.advanceTimersByTime(9_000);
    expect(f.made.oscillators).toBe(playing + 8);
  } finally { vi.useRealTimers(); }
});
