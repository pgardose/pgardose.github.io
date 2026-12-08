import * as THREE from 'three';

/** Ring of seven pedestals around the central holotable. Angle 0 faces the visitor (+z). */
export const RING_RADIUS = 7;
export const PEDESTAL_HEIGHT = 1;
export const HOLO_Y = PEDESTAL_HEIGHT + 0.95;
export const TABLE_SPOT = new THREE.Vector3(0, 2.75, 0);
export const SELECTED_SCALE = 1.75;

/** Evenly spaced: the front tier nearest the visitor, the back tier around the far side. */
const STEP = 360 / 7;
const ANGLES: Record<string, number> = {
  orrery: 0,
  retroboard: -STEP,
  'notemaster-ai': STEP,
  snapnote: 2 * STEP,
  evertrace: -2 * STEP,
  isla: 3 * STEP,
  'flip-tracker': -3 * STEP,
};

export function pedestalPosition(slug: string, fallbackIndex = 0): THREE.Vector3 {
  const deg = ANGLES[slug] ?? fallbackIndex * STEP;
  const a = THREE.MathUtils.degToRad(deg);
  return new THREE.Vector3(Math.sin(a) * RING_RADIUS, 0, Math.cos(a) * RING_RADIUS);
}

export const WORKSTATION_POS = new THREE.Vector3(-9.6, 0, 2.6);

/** Camera shots: [position, target] */
export type Shot = [THREE.Vector3, THREE.Vector3];

export const SHOT_START: Shot = [new THREE.Vector3(6, 17, 36), new THREE.Vector3(0, 1, 0)];
/** Where the intro settles: on Orrery's hologram, the rest of the lab around it. */
export const SHOT_HOME: Shot = [new THREE.Vector3(1.4, 4.4, 15.8), new THREE.Vector3(0, 1.9, 5.2)];
export const SHOT_OVERVIEW: Shot = [new THREE.Vector3(0, 10, 18), new THREE.Vector3(0, 1.2, 0)];

/** Look at the holotable from behind the selected project's (now empty) pedestal. */
export function shotForSelected(slug: string, index: number): Shot {
  const dir = pedestalPosition(slug, index).setY(0).normalize();
  const pos = dir.clone().multiplyScalar(12.5).setY(6.6);
  return [pos, TABLE_SPOT.clone().setY(2.35)];
}

export const SHOT_WORKSTATION: Shot = [
  new THREE.Vector3(-5.2, 3.3, 7.4),
  new THREE.Vector3(WORKSTATION_POS.x, 1.6, WORKSTATION_POS.z),
];
