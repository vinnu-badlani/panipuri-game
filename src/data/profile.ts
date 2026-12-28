import type { ChallengeId, ModeId } from '../game/types.ts';
import type { Upgrades } from '../game/mechanics/Progression.ts';
import type { QualitySetting } from '../game/quality.ts';

export interface Entry { name: string; score: number; served: number; date: string }
export type Board = 'classic' | 'rush' | 'mela';

export interface Profile {
  best: { classic: number; rush: number; mela: number };
  bestCombo: number;
  totalCoins: number;
  gamesPlayed: number;
  totalServed: number;
  challenges: ChallengeId[];
  sound: boolean;
  music: boolean;
  tutorialDone: boolean;
  /** Coins already spent. The wallet is totalCoins minus this. */
  spent: number;
  upgrades: Upgrades;
  achievements: string[];
  boards: Record<Board, Entry[]>;
  playerName: string;
  xp: number;
  lastDaily: string;
  streak: number;
  quality: QualitySetting;
}

export const DEFAULT_PROFILE: Profile = {
  best: { classic: 0, rush: 0, mela: 0 }, bestCombo: 0, totalCoins: 0, gamesPlayed: 0, totalServed: 0,
  challenges: [], sound: true, music: true, tutorialDone: false,
  spent: 0, upgrades: {}, achievements: [], boards: { classic: [], rush: [], mela: [] }, playerName: 'You', xp: 0, lastDaily: '', streak: 0, quality: 'auto',
};

export const wallet = (p: Profile) => p.totalCoins - p.spent;

/**
 * Where player progress is kept. The game only talks to this interface, so a Supabase
 * version can replace LocalProfileRepository without touching game code.
 */
export interface ProfileRepository {
  load(): Profile;
  save(p: Profile): void;
  /** Hook for a future global leaderboard. */
  submitScore?(mode: ModeId, score: number): Promise<void>;
}

const KEY = 'pani-puri-king:v1';

class LocalProfileRepository implements ProfileRepository {
  load(): Profile {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Profile>;
      return { ...DEFAULT_PROFILE, ...saved, best: { ...DEFAULT_PROFILE.best, ...saved.best }, boards: { ...DEFAULT_PROFILE.boards, ...saved.boards } };
    } catch {
      return DEFAULT_PROFILE;
    }
  }
  save(p: Profile) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: play on without saving */ }
  }
}

export const profiles: ProfileRepository = new LocalProfileRepository();
