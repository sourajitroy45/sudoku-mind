const pad = (n: number) => String(n).padStart(2, '0');

/** m:ss under an hour, h:mm:ss from an hour. */
export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export const LEVEL_LABEL = { EASY: 'Easy', MEDIUM: 'Medium', HARD: 'Hard', EXPERT: 'Expert' } as const;
export const modeLabel = (size: number, level: keyof typeof LEVEL_LABEL) => `${size}×${size} · ${level}`;
