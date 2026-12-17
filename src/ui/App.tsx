import { useRoute } from './route';
import { Hub } from './Hub';
import { ArcadeScreen } from './ArcadeScreen';

export function App() {
  const [route, go] = useRoute();
  if (route.name === 'arcade') return <ArcadeScreen onBack={() => go({ name: 'hub' })} />;
  return <Hub onArcade={() => go({ name: 'arcade', band: 'EASY' })} />;
}
