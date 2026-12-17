import { useEffect, useState } from 'react';
import { registerSW } from '../sw-register';
import { useRoute, type Go, type Route } from './route';
import { GameScreen } from './GameScreen';
import { Home } from './Hub';
import { PlayPicker } from './PlayPicker';
import { StoreProvider } from './store';
import { UpdateToast } from './UpdateToast';
import './screens.css';

function Placeholder({ go, label }: { go: Go; label: string }) {
  return (
    <main className="screen center">
      <p className="pixel glow">{label}</p>
      <button className="btn" onClick={() => go({ name: 'home' })}>HOME</button>
    </main>
  );
}

function Screen({ route, go }: { route: Route; go: Go }) {
  switch (route.name) {
    case 'play': return <PlayPicker go={go} />;
    case 'game': return <GameScreen key={route.id} id={route.id} go={go} />;
    case 'saved': return <Placeholder go={go} label="SAVED GAMES" />;
    case 'settings': return <Placeholder go={go} label="SETTINGS" />;
    default: return <Home go={go} />;
  }
}

export function App() {
  const [route, go] = useRoute();
  const [applyUpdate, setApplyUpdate] = useState<(() => void) | null>(null);
  useEffect(() => registerSW(apply => setApplyUpdate(() => apply)), []);
  const splash = (
    <main className="screen center"><h1 className="pixel glow pulse title">SUDOKU<br />MIND</h1></main>
  );
  return (
    <StoreProvider fallback={splash}>
      <Screen route={route} go={go} />
      {applyUpdate && <UpdateToast onApply={applyUpdate} />}
    </StoreProvider>
  );
}
