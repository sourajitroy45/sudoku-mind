import { CHORD_SECONDS, CROSSFADE_SECONDS, EFFECTS, MUSIC_CHORDS, MUSIC_GAIN, noteFreq, OUTPUT_GAIN, type SoundName } from './patches';

export type SoundEngine = {
  /** Call from a user gesture: creates/resumes audio (iOS requires a gesture). */
  unlock(): void;
  play(n: SoundName): void;
  setVolume(v: number): void;
  setEffects(on: boolean): void;
  setMusic(on: boolean): void;
  /** iPhone: play even with the silent switch on (this pauses other apps' music while we play). */
  setPlayOnSilent(on: boolean): void;
  /** The app is hidden / shown again. */
  suspend(): void;
  resume(): void;
  status(): 'unsupported' | 'waiting' | 'on';
};

/** Safari's Audio Session API (iOS 17+): 'playback' is heard through the silent switch, 'auto' is not. */
type AudioSessionLike = { type: string };

type Ctor = typeof AudioContext;
const defaultCtor = (): Ctor | undefined =>
  typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext);

const defaultSession = (): AudioSessionLike | undefined =>
  typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { audioSession?: AudioSessionLike }).audioSession;

/** Web Audio synth for effects and an ambient pad. Every method is a silent no-op without audio support. */
export function createSoundEngine(
  env: { AudioContext?: Ctor; audioSession?: AudioSessionLike } = { AudioContext: defaultCtor(), audioSession: defaultSession() },
): SoundEngine {
  const AC = env.AudioContext;
  const session = env.audioSession;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let volume = 0.6, effects = true, musicOn = false, playOnSilent = true;
  let music: { stop(): void } | null = null;
  /** The app is hidden: nothing may start audio until it's shown again. */
  let hidden = false;

  const safe = (f: () => void) => { try { f(); } catch { /* audio must never break the game */ } };

  /** 'playback' only while there is something to hear, so other apps' music is left alone otherwise. */
  const applySession = () => safe(() => { if (session) session.type = playOnSilent && (effects || musicOn) ? 'playback' : 'auto'; });

  function ensure(): AudioContext | null {
    if (!AC) return null;
    if (!ctx) safe(() => {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume * OUTPUT_GAIN;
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

  /** iOS starts audio only once a sound starts inside the gesture: one silent sample does it. */
  const startSilent = (c: AudioContext) => safe(() => {
    const src = c.createBufferSource();
    src.buffer = c.createBuffer(1, 1, c.sampleRate);
    src.connect(c.destination);
    src.start(0);
  });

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
      if (hidden) return;
      const c = ensure();
      if (!c) return;
      if (c.state !== 'running') { startSilent(c); void wake(c); }
      if (musicOn) startMusic();
    }),
    play: name => safe(() => {
      if (!effects || !ctx || !master) return;
      if (ctx.state === 'running') { sound(name); return; }
      if (hidden) return;
      // Sounds follow taps, which are gestures: try to (re)start audio, then play.
      const c = ctx;
      void wake(c).then(() => { if (c.state === 'running') safe(() => sound(name)); });
    }),
    setVolume: v => safe(() => { volume = Math.min(1, Math.max(0, v)); if (ctx && master) master.gain.setTargetAtTime(volume * OUTPUT_GAIN, ctx.currentTime, 0.05); }),
    setEffects: on => { effects = on; applySession(); },
    setMusic: on => safe(() => { musicOn = on; applySession(); if (on && ctx) startMusic(); else if (!on) stopMusic(); }),
    setPlayOnSilent: on => { playOnSilent = on; applySession(); },
    // Hidden: close the context rather than suspend it. An iPhone home-screen app can come back with a
    // context that reports 'running' but stays silent (WebKit bug 291892); the next tap opens a fresh one.
    suspend: () => safe(() => {
      hidden = true;
      stopMusic();
      const c = ctx;
      ctx = null; master = null;
      if (c) void Promise.resolve(c.close?.()).catch(() => undefined);
    }),
    resume: () => { hidden = false; },
    status: () => (!AC ? 'unsupported' : ctx && ctx.state === 'running' ? 'on' : 'waiting'),
  };
}
