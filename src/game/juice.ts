/** Game-feel values shared by the camera, post effects and animations. Visual only: the rules never read them. */
export const juice = {
  /** Seconds of hit stop left. */
  stop: 0,
  /** 0..1 screen flash, with its colour as linear RGB. */
  flash: 0,
  flashColor: [1, 0.85, 0.4] as [number, number, number],
  /** 0..1 camera punch-in. */
  punch: 0,
  /** Where the camera leans, in world x. */
  leanX: 0,
  /** Screen position of the front customer, 0..1, for floating score text. */
  anchor: { x: 0.6, y: 0.42 },
};

/** Animation delta: nearly frozen during hit stop. */
export const vdt = (dt: number) => Math.min(dt, 0.05) * (juice.stop > 0 ? 0.08 : 1);
