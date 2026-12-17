import { useEffect, useState } from 'react';
import { registerSW } from '../sw-register';
import { useRoute } from './route';
import { Hub } from './Hub';
import { ArcadeScreen } from './ArcadeScreen';
import { UpdateToast } from './UpdateToast';

export function App() {
  const [route, go] = useRoute();
  const [applyUpdate, setApplyUpdate] = useState<(() => void) | null>(null);
  useEffect(() => registerSW(apply => setApplyUpdate(() => apply)), []);

  return (
    <>
      {route.name === 'arcade'
        ? <ArcadeScreen onBack={() => go({ name: 'hub' })} />
        : <Hub onArcade={() => go({ name: 'arcade', band: 'EASY' })} />}
      {applyUpdate && <UpdateToast onApply={applyUpdate} />}
    </>
  );
}
