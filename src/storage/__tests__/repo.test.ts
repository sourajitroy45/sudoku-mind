import { memoryKV } from '../kv';
import { loadSettings, saveGame, latestSaved, listSaved, listHistory, getGame } from '../repo';
import { DEFAULT_SETTINGS } from '../../game/settings';
import { giveUp, selectCell, enterSymbol } from '../../game/game';
import { clock, start } from '../../game/__tests__/helpers';

test('settings default and merge', async () => {
  const kv = memoryKV();
  expect(await loadSettings(kv)).toEqual(DEFAULT_SETTINGS);
  await kv.put('settings', 'settings', { livesOn: true });
  expect(await loadSettings(kv)).toEqual({ ...DEFAULT_SETTINGS, livesOn: true });
});
test('playing games are saved; finished ones move to history', async () => {
  const kv = memoryKV(); const g = start([0, 1]);
  await saveGame(kv, g); expect((await latestSaved(kv))!.id).toBe('g1');
  await saveGame(kv, giveUp(g, clock()));
  expect(await listSaved(kv)).toEqual([]); expect((await listHistory(kv))[0].status).toBe('gaveUp');
  expect((await getGame(kv, 'g1'))!.status).toBe('gaveUp');
});
test('saved game survives a pack change', async () => {
  const kv = memoryKV(); await saveGame(kv, selectCell(start([0, 1]), 0, clock()));
  const back = (await latestSaved(kv))!;
  expect(enterSymbol(back, 1, clock()).result.kind).toBe('correct');   // uses its own solution, no pack needed
});

test('0.2 settings upgrade: prologue once, others kept', async () => {
  const kv = memoryKV();
  const v02 = { ...DEFAULT_SETTINGS, livesOn: true } as Partial<typeof DEFAULT_SETTINGS>;
  delete v02.prologueSeen;
  await kv.put('settings', 'settings', v02);
  expect(await loadSettings(kv)).toMatchObject({ livesOn: true, prologueSeen: false });
});
test('settings saved by 0.4.0 load with sound playing through the iPhone silent switch', async () => {
  const kv = memoryKV();
  const { playOnSilent: _, ...v040 } = DEFAULT_SETTINGS;
  await kv.put('settings', 'settings', { ...v040, volume: 0.4 });
  expect(await loadSettings(kv)).toMatchObject({ playOnSilent: true, volume: 0.4 });
});
