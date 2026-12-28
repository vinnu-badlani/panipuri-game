import type { ChallengeId, ModeId, RoundStats } from '../types.ts';

export interface Challenge {
  id: ChallengeId;
  title: string;
  detail: string;
  /** Seconds, or null for no limit. */
  time: number | null;
  goal: number;
  maxPuris: number;
  /** Difficulty is fixed inside a challenge so every attempt is comparable. */
  difficulty: number;
  strict: boolean;
  progress: (s: RoundStats, combo: number) => number;
}

export const CHALLENGES: Challenge[] = [
  { id: 'speedFive', title: 'Toofan Mail', detail: 'Complete 5 orders in 30 seconds', time: 30, goal: 5, maxPuris: 1, difficulty: 0.1, strict: false, progress: (s) => s.served },
  { id: 'noMistakes', title: 'Saaf Haath', detail: 'Serve 10 customers without a mistake', time: null, goal: 10, maxPuris: 2, difficulty: 0.5, strict: true, progress: (s) => s.served },
  { id: 'perfectPuris', title: 'Bees Ka Dum', detail: 'Make 20 perfect pani puris in 2 minutes', time: 120, goal: 20, maxPuris: 4, difficulty: 0.6, strict: false, progress: (s) => s.perfectPuris },
  { id: 'comboTen', title: 'Combo Samrat', detail: 'Reach a 10x combo in 3 minutes', time: 180, goal: 10, maxPuris: 2, difficulty: 0.45, strict: false, progress: (s) => s.bestCombo },
];
export const getChallenge = (id: ChallengeId | null) => CHALLENGES.find((c) => c.id === id) ?? null;

export const CLASSIC_SECONDS = 90;
export const RUSH_LIVES = 3;
export const MELA_SECONDS = 60;
/** Festival: every perfect order buys a little more time. */
export const MELA_BONUS_SECONDS = 3;

/** 0..1 order difficulty at a point in the round. */
export function difficultyAt(mode: ModeId, elapsed: number, challenge: Challenge | null): number {
  if (challenge) return challenge.difficulty;
  if (mode === 'rush') return Math.min(1, 0.15 + elapsed / 100);
  if (mode === 'practice') return 0;
  if (mode === 'zen') return Math.min(0.7, elapsed / 240);
  if (mode === 'mela') return Math.min(1, 0.3 + elapsed / 90);
  return Math.min(1, elapsed / (CLASSIC_SECONDS * 0.85));
}

/** Seconds until the next customer joins the queue. */
export function spawnGap(mode: ModeId, difficulty: number): number {
  if (mode === 'king') return 1.2;
  if (mode === 'mela') return 2.8 - difficulty * 1.2;
  if (mode === 'rush') return 4.6 - difficulty * 2.4;
  return 6 - difficulty * 3.4;
}

export function patienceFactor(mode: ModeId, elapsed: number): number {
  if (mode === 'rush') return Math.max(0.42, 0.95 - elapsed / 260);
  if (mode === 'classic') return 1.1 - 0.3 * Math.min(1, elapsed / CLASSIC_SECONDS);
  return 1.1;
}
