import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, type Settings } from '../game/settings';
import { openIdbKV } from '../storage/idb';
import { memoryKV, type KV } from '../storage/kv';
import { resilientKV } from '../storage/resilient';
import { loadSettings, saveSettings } from '../storage/repo';

type Store = { kv: KV; settings: Settings; setSettings(s: Settings): void; persistent: boolean };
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

  if (!state) return <>{fallback}</>;
  const setSettings = (settings: Settings) => {
    setState({ ...state, settings });
    void saveSettings(state.kv, settings);
  };
  return <StoreContext.Provider value={{ ...state, setSettings }}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
