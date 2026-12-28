/** Upgrades, achievements, levels and rewards. Rules only, no rendering. */
import type { ModeId, RoundStats } from '../types.ts';

export type UpgradeId = 'fan' | 'tipjar' | 'watch' | 'charm' | 'lights' | 'gold';
export interface Upgrade { id: UpgradeId; title: string; detail: string; icon: string; costs: number[] }

/** Bought with coins. Helpers never apply in King Challenges, so crowns mean the same for everyone. */
export const UPGRADES: Upgrade[] = [
  { id: 'fan', title: 'Table fan', detail: 'Customers wait 8% longer', icon: '🌀', costs: [150, 400, 900] },
  { id: 'tipjar', title: 'Tip jar', detail: '+10% coins on every order', icon: '🫙', costs: [200, 500, 1100] },
  { id: 'watch', title: "Chacha's watch", detail: '+5 seconds in Classic', icon: '⌚', costs: [250, 600, 1200] },
  { id: 'charm', title: 'Nimbu-mirchi', detail: 'Saves your combo once a round', icon: '🍋', costs: [500, 1500] },
  { id: 'lights', title: 'Festival lights', detail: 'Decorate the cart', icon: '🏮', costs: [350] },
  { id: 'gold', title: 'Brass fittings', detail: 'A cart fit for a king', icon: '👑', costs: [1500] },
];
export type Upgrades = Partial<Record<UpgradeId, number>>;

export const usesUpgrades = (mode: ModeId) => mode === 'classic' || mode === 'rush' || mode === 'mela';
export const upgradeCost = (id: UpgradeId, level: number): number | null => UPGRADES.find((u) => u.id === id)!.costs[level] ?? null;

export interface AchievementInput {
  stats: RoundStats; combo: number; totalServed: number; totalCoins: number; crowns: number; mode: ModeId;
}
export interface Achievement { id: string; title: string; detail: string; reward: number; test: (i: AchievementInput) => boolean }
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', title: 'Bohni', detail: 'Serve your first customer', reward: 20, test: (i) => i.stats.served >= 1 },
  { id: 'combo5', title: 'Garam Haath', detail: 'Reach a 5x combo', reward: 40, test: (i) => i.stats.bestCombo >= 5 },
  { id: 'combo10', title: 'Toofani', detail: 'Reach a 10x combo', reward: 100, test: (i) => i.stats.bestCombo >= 10 },
  { id: 'ten', title: 'Bheed Manager', detail: 'Serve 10 customers in one round', reward: 60, test: (i) => i.stats.served >= 10 },
  { id: 'puris25', title: 'Puri Machine', detail: '25 perfect puris in one round', reward: 80, test: (i) => i.stats.perfectPuris >= 25 },
  { id: 'clean', title: 'Saaf Suthra', detail: '8 served with no wrong puri or walk-off', reward: 80, test: (i) => i.stats.served >= 8 && i.stats.wrong === 0 && i.stats.lost === 0 },
  { id: 'score3k', title: 'Chaat Star', detail: 'Score 3,000 in a round', reward: 80, test: (i) => i.stats.score >= 3000 },
  { id: 'score8k', title: 'Chaat Legend', detail: 'Score 8,000 in a round', reward: 200, test: (i) => i.stats.score >= 8000 },
  { id: 'hundred', title: 'Mohalla Favourite', detail: 'Serve 100 customers in all', reward: 150, test: (i) => i.totalServed >= 100 },
  { id: 'rich', title: 'Seth ji', detail: 'Earn 2,000 coins in all', reward: 150, test: (i) => i.totalCoins >= 2000 },
  { id: 'mela', title: 'Mela Hero', detail: 'Serve 12 customers in Festival mode', reward: 100, test: (i) => i.mode === 'mela' && i.stats.served >= 12 },
  { id: 'crowns', title: 'Char Taj', detail: 'Win all four crowns', reward: 300, test: (i) => i.crowns >= 4 },
];

export const newAchievements = (have: readonly string[], i: AchievementInput) => ACHIEVEMENTS.filter((a) => !have.includes(a.id) && a.test(i));

/** Level n needs 400 more XP than level n-1. XP is a tenth of every score. */
export function levelFor(xp: number) {
  let level = 1, need = 400, left = xp;
  while (left >= need) { left -= need; need += 400; level++; }
  return { level, into: left, need };
}
export const LEVEL_REWARD = 50;

/** Daily gift: grows with each day in a row, up to a week. */
export function dailyReward(last: string, streak: number, today: string) {
  if (last === today) return null;
  const yesterday = new Date(`${today}T00:00:00Z`).getTime() - 86_400_000;
  const next = last === new Date(yesterday).toISOString().slice(0, 10) ? streak + 1 : 1;
  return { streak: next, coins: 25 * Math.min(7, next) };
}
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Adaptive difficulty: -1 (struggling) to 1 (flying). Moves a little with every customer. */
export const adjustSkill = (skill: number, delta: number) => Math.min(1, Math.max(-1, skill + delta));

/** Customer satisfaction, 0..100. A happy street tips better. */
export const clampMood = (s: number) => Math.min(100, Math.max(0, s));
export const tipBoost = (satisfaction: number) => 1 + Math.max(0, satisfaction - 70) / 100;
export const starsFor = (satisfaction: number) => Math.max(1, Math.min(5, Math.round(satisfaction / 20)));
