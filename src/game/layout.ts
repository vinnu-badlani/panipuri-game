import { Vector3 } from 'three';
import { BIN_AT, MOUTH_AT, PREP_AT } from './anchors.ts';

export * from './anchors.ts';
/** World positions shared by the stall, food animations and particles. Vendor stands at +z, customers at -z. */
export const PREP = new Vector3(...PREP_AT);
export const TRAY = new Vector3(0, 1.2, -0.12);
export const BIN = new Vector3(...BIN_AT);
export const MOUTH = new Vector3(...MOUTH_AT);

/** Wet patches on the street as [x, z, radiusX, radiusZ]. The reflection pass and the meshes share them. */
export const PUDDLES: [number, number, number, number][] = [[-1.7, -2.2, 0.8, 0.5], [1.9, -3.6, 1.0, 0.6], [0.2, -4.9, 1.3, 0.5], [2.6, 1.9, 0.9, 0.6]];
