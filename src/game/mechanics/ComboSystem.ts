/** Points multiplier for a run of consecutive perfect orders: x1, x1.2, x1.4 ... capped at x3. */
export const comboMultiplier = (combo: number) => Math.min(3, 1 + Math.max(0, combo - 1) * 0.2);

const MILESTONES: Record<number, string> = {
  2: 'Badhiya!', 3: 'Ekdum Mast!', 5: 'Zabardast!', 7: 'Kya Baat Hai!', 10: 'PANI PURI KING!',
};
export const comboMilestone = (combo: number): string | null =>
  MILESTONES[combo] ?? (combo > 10 && combo % 5 === 0 ? 'Unstoppable!' : null);
