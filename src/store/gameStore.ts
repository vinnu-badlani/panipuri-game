import { create } from 'zustand';
import { profiles, wallet, type Board, type Profile } from '../data/profile.ts';
import { LEVEL_REWARD, adjustSkill, clampMood, dailyReward, levelFor, newAchievements, tipBoost, todayKey, upgradeCost, usesUpgrades, type UpgradeId } from '../game/mechanics/Progression.ts';
import type { QualitySetting } from '../game/quality.ts';
import { emit } from '../game/events.ts';
import { CUSTOMER_TYPES, createCustomer, makeLook, patienceDrain, shouldChangeMind } from '../game/customers/CustomerAI.ts';
import { comboMilestone } from '../game/mechanics/ComboSystem.ts';
import { addIngredient, canServe, emptyBuild, findMatch } from '../game/mechanics/CookingSystem.ts';
import { live, resetLive } from '../game/mechanics/GameTimer.ts';
import { CLASSIC_SECONDS, MELA_BONUS_SECONDS, MELA_SECONDS, RUSH_LIVES, difficultyAt, getChallenge, patienceFactor, spawnGap } from '../game/mechanics/Modes.ts';
import { changeMind, pick } from '../game/mechanics/OrderSystem.ts';
import { SCORING, applyPenalty, scoreOrder } from '../game/mechanics/ScoringSystem.ts';
import type { ChallengeId, Customer, Ingredient, ModeId, Phase, PuriBuild, RoundStats } from '../game/types.ts';

export interface GameState {
  phase: Phase;
  mode: ModeId;
  challenge: ChallengeId | null;
  /** 3, 2, 1 before a round. */
  countdown: number;
  /** Whole seconds shown on the clock. */
  clock: number;
  lives: number;
  build: PuriBuild;
  customers: Customer[];
  stats: RoundStats;
  combo: number;
  /** 0..100, how happy the street is this round. */
  satisfaction: number;
  /** -1..1, drives adaptive difficulty in Classic and Rush. */
  skill: number;
  /** Combo saves left from the charm. */
  shields: number;
  newBest: boolean;
  won: boolean;
  endReason: string;
  profile: Profile;

  start(mode: ModeId, challenge?: ChallengeId | null): void;
  replay(): void;
  toMenu(): void;
  pause(): void;
  resume(): void;
  tick(dt: number): void;
  pickPuri(): void;
  crack(): void;
  add(i: Ingredient): void;
  serve(): void;
  bin(): void;
  /** The one big button: pick, crack or serve depending on the puri. */
  action(): void;
  finishPractice(): void;
  setSetting(key: 'sound' | 'music', on: boolean): void;
  setQuality(q: QualitySetting): void;
  setName(name: string): void;
  buy(id: UpgradeId): void;
  claimDaily(): void;
  /** Ends a Zen session and shows the results. */
  closeStall(): void;
}

const freshStats = (): RoundStats => ({ score: 0, coins: 0, served: 0, perfect: 0, wrong: 0, lost: 0, perfectPuris: 0, bestCombo: 0 });
const LEAVE_SECONDS = 2.4;
const MAX_QUEUE = 3;

let nextId = 1;
let countdownLeft = 0;
const leaveTimers = new Map<number, number>();

export const isWaiting = (c: Customer) => c.state === 'waiting';
export const frontCustomer = (s: Pick<GameState, 'customers'>) => s.customers.find(isWaiting) ?? null;

function practiceCustomer(): Customer {
  return {
    id: nextId++, type: 'regular', name: 'Sharma ji', look: { ...makeLook('regular', () => 0.3), hairStyle: 'short', moustache: true },
    order: { fillings: ['aloo'], items: [{ pani: 'teekha', chutney: false, sev: false, done: false }] },
    state: 'waiting', line: 'Naya stall? Araam se banao, main hoon yahan.', maxPatience: 1e9, hadMistake: false, hasChangedMind: false,
  };
}

export const useGame = create<GameState>((set, get) => {
  const saveProfile = (p: Profile) => { profiles.save(p); set({ profile: p }); };

  const patch = (id: number, f: (c: Customer) => Customer) =>
    set((s) => ({ customers: s.customers.map((c) => (c.id === id ? f(c) : c)) }));

  const sendAway = (id: number, state: 'happyLeave' | 'angryLeave', line: string) => {
    leaveTimers.set(id, LEAVE_SECONDS);
    patch(id, (c) => ({ ...c, state, line }));
  };

  const award = () => {
    const { stats, mode, combo, profile } = get();
    if (mode === 'practice') return;
    const got = newAchievements(profile.achievements, {
      stats, combo, mode, crowns: profile.challenges.length,
      totalServed: profile.totalServed + (get().phase === 'over' ? 0 : stats.served),
      totalCoins: profile.totalCoins + (get().phase === 'over' ? 0 : stats.coins),
    });
    if (!got.length) return;
    saveProfile({
      ...profile,
      achievements: [...profile.achievements, ...got.map((a) => a.id)],
      totalCoins: profile.totalCoins + got.reduce((n, a) => n + a.reward, 0),
    });
    got.forEach((a) => emit({ t: 'toast', icon: '🏆', title: a.title, sub: `${a.detail} · +${a.reward} coins` }));
  };

  const finish = (won: boolean, endReason: string) => {
    const { stats, mode, challenge, profile } = get();
    const key: Board | null = mode === 'rush' || mode === 'classic' || mode === 'mela' ? mode : null;
    const newBest = key !== null && stats.score > profile.best[key];
    const xp = profile.xp + (mode === 'practice' ? 0 : Math.round(stats.score / 10));
    const ups = levelFor(xp).level - levelFor(profile.xp).level;
    const next: Profile = {
      ...profile,
      xp,
      boards: key && stats.score > 0
        ? { ...profile.boards, [key]: [...profile.boards[key], { name: profile.playerName, score: stats.score, served: stats.served, date: todayKey() }].sort((a, b) => b.score - a.score).slice(0, 10) }
        : profile.boards,
      best: newBest && key ? { ...profile.best, [key]: stats.score } : profile.best,
      bestCombo: Math.max(profile.bestCombo, stats.bestCombo),
      totalCoins: profile.totalCoins + stats.coins + ups * LEVEL_REWARD,
      gamesPlayed: profile.gamesPlayed + 1,
      totalServed: profile.totalServed + stats.served,
      challenges: won && challenge && !profile.challenges.includes(challenge) ? [...profile.challenges, challenge] : profile.challenges,
    };
    saveProfile(next);
    if (key && stats.score > 0) void profiles.submitScore?.(mode, stats.score);
    set({ phase: 'over', newBest, won, endReason });
    if (ups > 0) emit({ t: 'toast', icon: '⭐', title: `Level ${levelFor(xp).level}!`, sub: `+${ups * LEVEL_REWARD} coins` });
    award();
    emit({ t: 'over', won: won || newBest });
  };

  const checkChallenge = () => {
    const { challenge, stats, combo, phase } = get();
    const ch = getChallenge(challenge);
    if (ch && phase === 'playing' && ch.progress(stats, combo) >= ch.goal) finish(true, 'Challenge complete');
  };

  return {
    phase: 'menu', mode: 'classic', challenge: null, countdown: 0, clock: CLASSIC_SECONDS, lives: RUSH_LIVES,
    build: emptyBuild(), customers: [], stats: freshStats(), combo: 0, newBest: false, won: false, endReason: '', satisfaction: 70, skill: 0, shields: 0,
    profile: profiles.load(),

    start(mode, challenge = null) {
      const ch = getChallenge(challenge);
      const up = usesUpgrades(mode) ? get().profile.upgrades : {};
      const seconds = mode === 'classic' ? CLASSIC_SECONDS + (up.watch ?? 0) * 5 : mode === 'mela' ? MELA_SECONDS : ch ? ch.time : null;
      resetLive(seconds);
      leaveTimers.clear();
      countdownLeft = 3;
      const practice = mode === 'practice';
      const first = practice ? practiceCustomer() : createCustomer(nextId++, 0, 1.1, ch?.maxPuris ?? 4, null);
      live.patience.set(first.id, 1);
      live.spawnIn = 2;
      set({
        mode, challenge, phase: practice ? 'playing' : 'countdown', countdown: 3, clock: seconds ?? 0, lives: RUSH_LIVES,
        build: emptyBuild(), customers: [first], stats: freshStats(), combo: 0, newBest: false, won: false, endReason: '', satisfaction: 70, skill: 0, shields: up.charm ?? 0,
      });
      emit(practice ? { t: 'arrive' } : { t: 'count', n: 3 });
    },
    replay() { get().start(get().mode, get().challenge); },
    toMenu() { set({ phase: 'menu', customers: [], build: emptyBuild() }); },
    pause() { if (get().phase === 'playing') set({ phase: 'paused' }); },
    resume() { if (get().phase === 'paused') set({ phase: 'playing' }); },

    tick(dt) {
      const s = get();
      if (s.phase === 'countdown') {
        countdownLeft -= dt * 1.25;
        const n = Math.ceil(countdownLeft);
        if (countdownLeft <= 0) { set({ phase: 'playing', countdown: 0 }); emit({ t: 'count', n: 0 }); }
        else if (n !== s.countdown) { set({ countdown: n }); emit({ t: 'count', n }); }
        return;
      }
      if (s.phase !== 'playing' && s.phase !== 'over') return;

      // Walk-offs keep playing out behind the results screen.
      for (const [id, left] of leaveTimers) {
        if (left - dt > 0) { leaveTimers.set(id, left - dt); continue; }
        leaveTimers.delete(id); live.patience.delete(id);
        set((st) => ({ customers: st.customers.filter((c) => c.id !== id) }));
      }
      if (s.phase === 'over') return;

      live.elapsed += dt;
      if (s.mode === 'practice') return;

      const timed = live.remaining !== Infinity;
      if (timed) live.remaining -= dt;
      const clock = timed ? Math.max(0, Math.ceil(live.remaining)) : Math.floor(live.elapsed);
      if (clock !== s.clock) {
        set({ clock });
        if (timed && clock <= 5 && clock > 0) emit({ t: 'lastSeconds' });
      }
      if (timed && live.remaining <= 0) {
        finish(false, s.mode === 'king' ? "Time's up" : 'Stall closed!');
        return;
      }

      const ch = getChallenge(s.challenge);
      // Classic and Rush ease off or push harder to suit the player. Challenges stay identical every time.
      const skill = s.mode === 'classic' || s.mode === 'rush' ? s.skill : 0;
      const difficulty = Math.min(1, Math.max(0, difficultyAt(s.mode, live.elapsed, ch) + skill * 0.08));
      const fan = usesUpgrades(s.mode) ? (s.profile.upgrades.fan ?? 0) : 0;

      // Arrivals. An empty counter always pulls the next customer in quickly.
      const waiting = get().customers.filter(isWaiting);
      live.spawnIn -= dt;
      if (waiting.length === 0) live.spawnIn = Math.min(live.spawnIn, 0.35);
      if (live.spawnIn <= 0 && waiting.length < MAX_QUEUE) {
        const c = createCustomer(nextId++, difficulty, patienceFactor(s.mode, live.elapsed) * (1 - skill * 0.1) * (1 + fan * 0.08), ch?.maxPuris ?? 4, waiting.at(-1) ?? null);
        live.patience.set(c.id, 1);
        live.spawnIn = spawnGap(s.mode, difficulty) * (1 - skill * 0.15);
        set((st) => ({ customers: [...st.customers, c] }));
        emit({ t: 'arrive' });
      }

      // Zen: nobody is in a hurry.
      if (s.mode === 'zen') return;

      // Patience.
      const front = waiting[0];
      for (const c of waiting) {
        const p = (live.patience.get(c.id) ?? 1) - patienceDrain(c, dt, c === front);
        live.patience.set(c.id, p);
        if (p <= 0) {
          sendAway(c.id, 'angryLeave', pick(Math.random, CUSTOMER_TYPES[c.type].leave));
          const lives = get().lives - (s.mode === 'rush' ? 1 : 0);
          set((st) => ({
            combo: 0, lives, skill: adjustSkill(st.skill, -0.35), satisfaction: clampMood(st.satisfaction - 18),
            stats: { ...st.stats, lost: st.stats.lost + 1, score: applyPenalty(st.stats.score, SCORING.customerLeft) },
          }));
          live.shake = 0.6;
          emit({ t: 'leave', customerId: c.id });
          emit({ t: 'penalty', points: SCORING.customerLeft, label: 'Customer left' });
          if (lives <= 0) { finish(false, 'Three customers walked away'); return; }
          if (ch?.strict) { finish(false, 'A customer walked away'); return; }
        } else if (c === front && shouldChangeMind(c, p, get().build.pani !== null)) {
          const change = changeMind(c.order);
          if (change) {
            const n = { teekha: 'teekha', meetha: 'meetha', hing: 'hing jeera' };
            patch(c.id, (x) => ({ ...x, order: change.order, hasChangedMind: true, line: `Ruko! ${n[change.from]} nahi, ${n[change.to]} chahiye!` }));
            emit({ t: 'changeMind', customerId: c.id });
          }
        }
      }
    },

    pickPuri() {
      const { phase, build } = get();
      if (phase !== 'playing' || build.stage !== 'empty') return;
      set({ build: { ...emptyBuild(nextId++), stage: 'whole' } });
      emit({ t: 'pick' });
    },
    crack() {
      const { phase, build } = get();
      if (phase !== 'playing' || build.stage !== 'whole') return;
      set({ build: { ...build, stage: 'cracked' } });
      emit({ t: 'crack' });
    },
    add(i) {
      const { phase, build } = get();
      if (phase !== 'playing') return;
      const r = addIngredient(build, i);
      if (!r.ok) { emit({ t: 'deny', msg: r.reason }); return; }
      set({ build: r.build });
      emit({ t: 'add', what: i });
    },
    bin() {
      const { phase, build } = get();
      if (phase !== 'playing' || build.stage === 'empty') return;
      set({ build: emptyBuild() });
      emit({ t: 'trash', build });
    },

    serve() {
      const s = get();
      if (s.phase !== 'playing') return;
      if (!canServe(s.build)) {
        emit({ t: 'deny', msg: s.build.stage !== 'cracked' ? 'Puri is not ready' : s.build.fillings.length ? 'Pani toh daalo!' : 'Filling first!' });
        return;
      }
      const c = frontCustomer(s);
      if (!c) { emit({ t: 'deny', msg: 'Next customer is coming…' }); return; }

      const build = s.build;
      const idx = findMatch(build, c.order);
      set({ build: emptyBuild() });
      emit({ t: 'serve', build, ok: idx >= 0, customerId: c.id });
      const info = CUSTOMER_TYPES[c.type];

      if (idx < 0) {
        patch(c.id, (x) => ({ ...x, hadMistake: true, line: pick(Math.random, info.wrong) }));
        live.patience.set(c.id, Math.max(0.05, (live.patience.get(c.id) ?? 1) - SCORING.wrongPatienceHit));
        live.shake = 0.8;
        const shielded = s.shields > 0 && s.combo >= 2;
        if (shielded) emit({ t: 'toast', icon: '🍋', title: 'Combo saved!', sub: 'Nimbu-mirchi did its job' });
        set((st) => ({
          combo: shielded ? st.combo : 0, shields: st.shields - (shielded ? 1 : 0), skill: adjustSkill(st.skill, -0.2), satisfaction: clampMood(st.satisfaction - 10),
          stats: { ...st.stats, wrong: st.stats.wrong + (c.hadMistake ? 0 : 1), score: applyPenalty(st.stats.score, SCORING.wrongServe) },
        }));
        if (s.mode !== 'practice') emit({ t: 'penalty', points: SCORING.wrongServe, label: 'Galat puri!' });
        if (getChallenge(s.challenge)?.strict) finish(false, 'One wrong puri went out');
        return;
      }

      const items = c.order.items.map((it, i) => (i === idx ? { ...it, done: true } : it));
      patch(c.id, (x) => ({ ...x, order: { ...x.order, items } }));
      set((st) => ({ stats: { ...st.stats, perfectPuris: st.stats.perfectPuris + 1 } }));

      if (items.every((i) => i.done)) {
        // A charmed combo survives the order that had the mistake.
        const combo = c.hadMistake ? get().combo : s.combo + 1;
        const r = scoreOrder({ type: c.type, puris: items.length, hadMistake: c.hadMistake, patienceLeft: live.patience.get(c.id) ?? 0, combo });
        const up = usesUpgrades(s.mode) ? s.profile.upgrades : {};
        const mood = clampMood(s.satisfaction + (r.perfect ? (r.fast ? 8 : 5) : 2));
        r.coins = Math.round(r.coins * (1 + (up.tipjar ?? 0) * 0.1) * tipBoost(s.satisfaction));
        if (s.mode === 'mela') r.points *= 2;
        set((st) => ({
          combo, satisfaction: mood, skill: adjustSkill(st.skill, r.perfect && r.fast ? 0.12 : 0.03),
          stats: {
            ...st.stats, score: st.stats.score + r.points, coins: st.stats.coins + r.coins, served: st.stats.served + 1,
            perfect: st.stats.perfect + (r.perfect ? 1 : 0), bestCombo: Math.max(st.stats.bestCombo, combo),
          },
        }));
        sendAway(c.id, 'happyLeave', pick(Math.random, info.happy));
        emit({ t: 'orderDone', customerId: c.id, points: r.points, coins: r.coins, perfect: r.perfect, fast: r.fast, combo });
        const text = r.perfect ? comboMilestone(combo) : null;
        if (text) { emit({ t: 'combo', n: combo, text }); if (combo >= 5) live.shake = 0.5; }
        if (s.mode === 'mela' && r.perfect) { live.remaining += MELA_BONUS_SECONDS; emit({ t: 'timeBonus', seconds: MELA_BONUS_SECONDS }); }
        award();
      }
      checkChallenge();
    },

    action() {
      const { build } = get();
      if (build.stage === 'empty') get().pickPuri();
      else if (build.stage === 'whole') get().crack();
      else get().serve();
    },

    finishPractice() {
      saveProfile({ ...get().profile, tutorialDone: true });
      get().start('classic');
    },
    setSetting(key, on) { saveProfile({ ...get().profile, [key]: on }); },
    setQuality(quality) { saveProfile({ ...get().profile, quality }); },
    setName(name) { saveProfile({ ...get().profile, playerName: name.slice(0, 14) }); },
    buy(id) {
      const p = get().profile, level = p.upgrades[id] ?? 0, cost = upgradeCost(id, level);
      if (cost === null || wallet(p) < cost) { emit({ t: 'deny', msg: cost === null ? 'Already maxed' : 'Not enough coins yet' }); return; }
      saveProfile({ ...p, spent: p.spent + cost, upgrades: { ...p.upgrades, [id]: level + 1 } });
      emit({ t: 'buy' });
    },
    claimDaily() {
      const p = get().profile, today = todayKey(), r = dailyReward(p.lastDaily, p.streak, today);
      if (!r) return;
      saveProfile({ ...p, lastDaily: today, streak: r.streak, totalCoins: p.totalCoins + r.coins });
      emit({ t: 'buy' });
      emit({ t: 'toast', icon: '🎁', title: `Day ${r.streak} gift`, sub: `+${r.coins} coins` });
    },
    closeStall() { if (get().mode === 'zen' && get().phase !== 'over') finish(false, 'Stall closed for the day'); },
  };
});
