import { EFFECTS, noteFreq, MUSIC_CHORDS, MUSIC_GAIN, OUTPUT_GAIN } from '../sound/patches';
import { DEFAULT_SETTINGS } from '../../game/settings';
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
    e.resume();                              // shown again: music waits for the next tap
    vi.advanceTimersByTime(9_000);
    expect(f.made.oscillators).toBe(playing);
    e.unlock();
    expect(f.made.oscillators).toBeGreaterThan(playing);
  } finally { vi.useRealTimers(); }
});

/** A fuller stand-in: tracks every context made, silent buffers started, and close(). */
function fakeAudio2(allowResume: () => boolean = () => true) {
  const made = { contexts: [] as Ctx2[], silentStarts: 0 };
  const param = () => { const p = { value: 0, setValueAtTime: (v: number) => { p.value = v; return p; }, linearRampToValueAtTime: (v: number) => { p.value = v; return p; },
    exponentialRampToValueAtTime: () => p, setTargetAtTime: (v: number) => { p.value = v; return p; }, cancelScheduledValues: () => p }; return p; };
  const node = () => ({ connect: (n: unknown) => n, disconnect: () => {} });
  class Ctx2 {
    state = 'suspended'; currentTime = 0; sampleRate = 48000; destination = node(); oscillators = 0; closed = false; gains: { gain: { value: number } }[] = [];
    constructor() { made.contexts.push(this); }
    resume() { if (allowResume()) { this.state = 'running'; return Promise.resolve(); } return Promise.reject(new Error('not a gesture')); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
    createGain() { const g = { ...node(), gain: param() }; this.gains.push(g); return g; }
    createOscillator() { this.oscillators++; return { ...node(), type: 'sine', frequency: param(), detune: param(), start: () => {}, stop: () => {} }; }
    createBiquadFilter() { return { ...node(), type: 'lowpass', frequency: param(), Q: param() }; }
    createBuffer() { return {}; }
    createBufferSource() { return { ...node(), buffer: null, start: () => { made.silentStarts++; } }; }
  }
  return { AudioContext: Ctx2 as unknown as typeof AudioContext, made };
}

test('unlocking starts a silent sound inside the tap, which iOS needs before audio runs', () => {
  const f = fakeAudio2();
  const e = createSoundEngine({ AudioContext: f.AudioContext });
  e.unlock();
  expect(f.made.silentStarts).toBe(1);
});
test('after the app was hidden, the next tap plays through a fresh audio context', async () => {
  const f = fakeAudio2();
  const e = createSoundEngine({ AudioContext: f.AudioContext });
  e.unlock(); await flush();
  e.suspend();                                // hidden: iOS home-screen apps can come back silent but "running"
  expect(f.made.contexts[0].closed).toBe(true);
  e.resume(); e.unlock(); await flush();      // shown again, then a tap
  expect(f.made.contexts).toHaveLength(2);
  e.play('tap');
  expect(f.made.contexts[1].oscillators).toBeGreaterThan(0);
  expect(f.made.contexts[0].oscillators).toBe(0);
});
test('sound plays through the iPhone silent switch while sound is on, unless that is turned off', () => {
  const session = { type: 'auto' };
  const e = createSoundEngine({ AudioContext: fakeAudio2().AudioContext, audioSession: session });
  e.setEffects(true); e.setPlayOnSilent(true);
  expect(session.type).toBe('playback');
  e.setPlayOnSilent(false);
  expect(session.type).toBe('auto');
  e.setPlayOnSilent(true); e.setEffects(false); e.setMusic(false);
  expect(session.type).toBe('auto');          // nothing to play: leave other apps' music alone
  e.setMusic(true);
  expect(session.type).toBe('playback');
});
test('effects are loud enough to hear on a phone speaker at the default volume', () => {
  const loudest = Math.max(...Object.values(EFFECTS).flat().map(n => n.gain));
  expect(loudest * OUTPUT_GAIN * DEFAULT_SETTINGS.volume).toBeGreaterThanOrEqual(0.1);
  const f = fakeAudio2();
  const e = createSoundEngine({ AudioContext: f.AudioContext });
  e.setVolume(0.6); e.unlock();
  expect(f.made.contexts[0].gains[0].gain.value).toBeCloseTo(0.6 * OUTPUT_GAIN);
});
test('status reports whether sound can play', async () => {
  expect(createSoundEngine({ AudioContext: undefined }).status()).toBe('unsupported');
  let allowed = false;
  const e = createSoundEngine({ AudioContext: fakeAudio2(() => allowed).AudioContext });
  expect(e.status()).toBe('waiting');
  e.unlock(); await flush();
  expect(e.status()).toBe('waiting');
  allowed = true; e.unlock(); await flush();
  expect(e.status()).toBe('on');
});
