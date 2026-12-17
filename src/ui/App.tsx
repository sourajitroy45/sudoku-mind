import { useRoute } from './route';
import { Hub } from './Hub';

export function App() {
  const [route, go] = useRoute();
  if (route.name === 'arcade') {
    return (
      <main className="screen center">
        <p className="pixel glow">ARCADE · EASY</p>
        <p className="mono dim">Loading cartridge…</p>
        <button className="btn" onClick={() => go({ name: 'hub' })}>BACK</button>
      </main>
    );
  }
  return <Hub onArcade={() => go({ name: 'arcade', band: 'EASY' })} />;
}
