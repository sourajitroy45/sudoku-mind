import { formatTime } from '../format';
test('formatTime', () => {
  expect(formatTime(0)).toBe('0:00'); expect(formatTime(65_000)).toBe('1:05'); expect(formatTime(3_726_000)).toBe('1:02:06');
});
