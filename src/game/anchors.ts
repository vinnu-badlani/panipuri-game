import type { Ingredient } from './types.ts';

/** World positions as plain arrays, so the audio and UI never pull the 3D library into the first download. */
export const COUNTER_Y = 1.0;
export const PREP_AT: [number, number, number] = [0, 1.3, 0.5];
export const BIN_AT: [number, number, number] = [1.75, 0.5, 0.9];
/** Roughly where a front customer's mouth is. */
export const MOUTH_AT: [number, number, number] = [0, 1.72, -1.08];
export const STATIONS: Record<Ingredient, [number, number, number]> = {
  aloo: [-0.92, COUNTER_Y, 0.36],
  chana: [-0.52, COUNTER_Y, 0.36],
  pyaaz: [0.52, COUNTER_Y, 0.36],
  sprouts: [0.92, COUNTER_Y, 0.36],
  teekha: [-1.0, COUNTER_Y, -0.36],
  meetha: [-0.66, COUNTER_Y, -0.36],
  hing: [0.66, COUNTER_Y, -0.36],
  chutney: [1.0, COUNTER_Y, -0.2],
  sev: [1.0, COUNTER_Y, -0.52],
};

export const QUEUE: [number, number][] = [[0, -1.42], [-1.0, -2.55], [1.05, -2.95], [-0.3, -3.8]];
