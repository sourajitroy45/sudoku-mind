import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, type Settings } from '../game/settings';
import { openIdbKV } from '../storage/idb';
import { memoryKV, type KV } from '../storage/kv';
import { resilientKV } from '../storage/resilient';
import { loadSettings, saveSettings } from '../storage/repo';
import { createSoundEngine, type SoundEngine } from './sound/engine';

/** One sound engine for the app; audio starts on the first tap (iOS requires a gesture). */
const sound: SoundEngine = createSoundEngine();

type Store = { kv: KV; settings: Settings; setSettings(s: Settings): void; persistent: boolean; sound: SoundEngine };
const StoreContext = createContext<Store | null>(null);

/** Opens IndexedDB once; shows `fallback` until it's ready. Falls back to memory if storage is blocked. */
export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [state, setState] = useState<{ kv: KV; settings: Settings; persistent: boolean } | null>(null);

  useEffect(() => {
    let live = true;
    openIdbKV()
      .then(kv => resilientKV(kv, () => openIdbKV()))
      .then(async kv => ({ kv, settings: await loadSettings(kv), persistent: true }))
      .catch(() => ({ kv: memoryKV(), settings: DEFAULT_SETTINGS, persistent: false }))
      .then(s => { if (live) setState(s); });
    return () => { live = false; };
  }, []);

  // Unlock audio on the first tap anywhere; pause it while the app is hidden.
  useEffect(() => {
    const unlock = () => sound.unlock();
    const onVis = () => (document.hidden ? sound.suspend() : sound.resume());
    window.addEventListener('pointerdown', unlock, { once: true });
    document.addEventListener('visibilitychange', onVis);
    return () => { window.removeEventListener('pointerdown', unlock); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  // Apply sound and comfort settings.
  const s = state?.settings;
  useEffect(() => {
    if (!s) return;
    sound.setEffects(s.soundEffects);
    sound.setVolume(s.volume);
    sound.setMusic(s.music);
    document.documentElement.classList.toggle('large-text', s.largerText);
  }, [s?.soundEffects, s?.volume, s?.music, s?.largerText]);

  if (!state) return <>{fallback}</>;
  const setSettings = (settings: Settings) => {
    setState({ ...state, settings });
    void saveSettings(state.kv, settings);
  };
  return <StoreContext.Provider value={{ ...state, setSettings, sound }}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
