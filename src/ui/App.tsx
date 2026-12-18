import { useEffect, useState } from 'react';
import { registerSW } from '../sw-register';
import { Aurora } from './Aurora';
import { useRoute, type Go, type Route } from './route';
import { GameScreen } from './GameScreen';
import { Home } from './Hub';
import { PlayPicker } from './PlayPicker';
import { Prologue } from './Prologue';
import { SavedGames } from './SavedGames';
import { SettingsScreen } from './SettingsScreen';
import { StoreProvider, useStore } from './store';
import { UpdateToast } from './UpdateToast';
import { Walkthrough } from './Walkthrough';
import { Constellations } from './Constellations';
import { LessonScreen } from './LessonScreen';
import './screens.css';

function Screen({ route, go }: { route: Route; go: Go }) {
  const { settings, setSettings } = useStore();
  // First launch (or a replay from Settings): Orrin's prologue before anything else.
  if (!settings.prologueSeen || route.name === 'prologue') {
    return <Prologue onDone={() => { setSettings({ ...settings, prologueSeen: true }); go({ name: 'home' }); }} />;
  }
  switch (route.name) {
    case 'play': return <PlayPicker go={go} />;
    case 'game': return <GameScreen key={route.id} id={route.id} go={go} />;
    case 'saved': return <SavedGames go={go} />;
    case 'settings': return <SettingsScreen go={go} />;
    case 'learn': return <Walkthrough key={route.id} id={route.id} go={go} />;
    case 'constellations': return <Constellations go={go} />;
    case 'lesson': return <LessonScreen key={route.id} id={route.id} go={go} />;
    default: return <Home go={go} />;
  }
}

export function App() {
  const [route, go] = useRoute();
  const [applyUpdate, setApplyUpdate] = useState<(() => void) | null>(null);
  useEffect(() => registerSW(apply => setApplyUpdate(() => apply)), []);
  const splash = (
    <main className="screen center"><h1 className="title pulse">Sudoku <span className="grad-text">Mind</span></h1></main>
  );
  return (
    <>
    <Aurora />
    <StoreProvider fallback={splash}>
      <Screen route={route} go={go} />
      {applyUpdate && <UpdateToast onApply={applyUpdate} />}
    </StoreProvider>
    </>
  );
}
