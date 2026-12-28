/** Fast-changing values. Kept outside React so the game loop never triggers a re-render. */
export const live = {
  elapsed: 0,
  /** Remaining seconds, or Infinity when the mode has no clock. */
  remaining: 0,
  spawnIn: 0,
  /** customer id -> 0..1 */
  patience: new Map<number, number>(),
  shake: 0,
};

export function resetLive(seconds: number | null) {
  live.elapsed = 0;
  live.remaining = seconds ?? Infinity;
  live.spawnIn = 0;
  live.patience.clear();
  live.shake = 0;
}

export function formatClock(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
