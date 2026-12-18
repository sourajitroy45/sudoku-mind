import { rankRing } from '../copy';
import { read } from './contrast';

test('the ring fills toward the next rank', () => {
  expect(rankRing(0)).toEqual({ name: 'Stargazer', fraction: 0, caption: '300 to Apprentice' });
  expect(rankRing(650)).toEqual({ name: 'Apprentice', fraction: 0.5, caption: '350 to Navigator' });
  expect(rankRing(10000)).toEqual({ name: 'Keeper', fraction: 1, caption: 'Keeper of the Observatory' });
  expect(rankRing(1234)).toMatchObject({ caption: '1,266 to Cartographer' });
});
test('the volume slider is a glass control at least 44 px tall', () => {
  expect(read('../screens.css')).toMatch(/\.volume \{[^}]*min-height: 44px/);
});
