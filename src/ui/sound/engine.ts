import { CHORD_SECONDS, CROSSFADE_SECONDS, EFFECTS, MUSIC_CHORDS, MUSIC_GAIN, noteFreq, type SoundName } from './patches';

export type SoundEngine = {
  /** Call from a user gesture: creates/resumes audio (iOS requires a gesture). */
  unlock(): void;
  play(n: SoundName): void;
  setVolume(v: number): void;
  setEffects(on: boolean): void;
  setMusic(on: boolean): void;
  suspend(): void;
  resume(): void;
};

type Ctor = typeof AudioContext;
const defaultCtor = (): Ctor | undefined =>
  typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext);

/** Web Audio synth for effects and an ambient pad. Every method is a silent no-op without audio support. */
export function createSoundEngine(env: { AudioContext?: Ctor } = { AudioContext: defaultCtor() }): SoundEngine {
  const AC = env.AudioContext;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let volume = 0.6, effects = true, musicOn = false;
  let music: { stop(): void } | null = null;
  /** The app is hidden: nothing may start or resume audio until it's shown again. */
  let paused = false;

  const safe = (f: () => void) => { try { f(); } catch { /* audio must never break the game */ } };

  function ensure(): AudioContext | null {
    if (!AC) return null;
    if (!ctx) safe(() => {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      (globalThis as { __smAudioCreated?: boolean }).__smAudioCreated = true;
    });
    return ctx;
  }

  function startMusic() {
    if (!ctx || !master || music) return;
    const c = ctx, out = c.createGain();
    out.gain.value = MUSIC_GAIN;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900; filter.Q.value = 0.4;
    const lfo = c.createOscillator(), lfoGain = c.createGain();
    lfo.frequency.value = 0.07; lfoGain.gain.value = 300;
    lfo.connect(lfoGain).connect(filter.frequency); lfo.start();
    filter.connect(out).connect(master);
    let chord = 0;
    let voices: { osc: OscillatorNode[]; gain: GainNode } | null = null;
    const playChord = () => safe(() => {
      if (c.state !== 'running') return;   // hidden or interrupted: no chords pile up at a frozen clock
      const t = c.currentTime, g = c.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + CROSSFADE_SECONDS);
      g.connect(filter);
      const osc = MUSIC_CHORDS[chord % MUSIC_CHORDS.length].flatMap(note => (['triangle', 'sine'] as OscillatorType[]).map((wave, i) => {
        const o = c.createOscillator(); o.type = wave; o.frequency.value = noteFreq(note); o.detune.value = i ? 6 : -6;
        const v = c.createGain(); v.gain.value = 0.18; o.connect(v).connect(g); o.start(t); return o;
      }));
      if (voices) {
        const old = voices;
        old.gain.gain.cancelScheduledValues(t);
        old.gain.gain.setValueAtTime(old.gain.gain.value, t); old.gain.gain.linearRampToValueAtTime(0, t + CROSSFADE_SECONDS);
        old.osc.forEach(o => o.stop(t + CROSSFADE_SECONDS + 0.1));
      }
      voices = { osc, gain: g };
      chord++;
    });
    playChord();
    const timer = setInterval(playChord, CHORD_SECONDS * 1000);
    music = {
      stop: () => safe(() => {
        clearInterval(timer);
        const t = c.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 1.5);
        voices?.osc.forEach(o => o.stop(t + 1.6)); lfo.stop(t + 1.6);
      }),
    };
  }

  function stopMusic() { music?.stop(); music = null; }

  /** Asks the context to run; browsers refuse outside a user gesture, and that's fine. */
  const wake = (c: AudioContext): Promise<void> => Promise.resolve(c.resume?.()).catch(() => undefined);

  function sound(name: SoundName) {
    if (!ctx || !master) return;
    const t0 = ctx.currentTime + 0.005;
    for (const note of EFFECTS[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = note.wave; o.frequency.value = note.freq;
      const s = t0 + note.start;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(note.gain, s + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, s + note.dur);
      o.connect(g).connect(master); o.start(s); o.stop(s + note.dur + 0.02);
    }
  }

  return {
    // Safe to call on every gesture: retries until the browser lets audio run (e.g. iOS counts
    // touchend/click, not a touch pointerdown) and recovers from interruptions like a phone call.
    unlock: () => safe(() => {
      const c = ensure();
      if (!c) return;
      if (c.state !== 'running') void wake(c);
      if (musicOn) startMusic();
    }),
    play: name => safe(() => {
      if (!effects || !ctx || !master) return;
      if (ctx.state === 'running') { sound(name); return; }
      if (paused) return;
      // Sounds follow taps, which are gestures: try to (re)start audio, then play.
      const c = ctx;
      void wake(c).then(() => { if (c.state === 'running') safe(() => sound(name)); });
    }),
    setVolume: v => safe(() => { volume = Math.min(1, Math.max(0, v)); if (ctx && master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05); }),
    setEffects: on => { effects = on; },
    setMusic: on => safe(() => { musicOn = on; if (on && ctx) startMusic(); else if (!on) stopMusic(); }),
    suspend: () => safe(() => { paused = true; if (ctx) void Promise.resolve(ctx.suspend()).catch(() => undefined); }),
    resume: () => safe(() => { paused = false; if (ctx) void wake(ctx); }),
  };
}
