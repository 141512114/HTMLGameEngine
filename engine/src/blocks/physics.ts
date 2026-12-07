import type { Level3 } from '../format/types';

// Values in tiles (multiply by settings.tileSize for pixels).
export const GRAVITY: Record<Level3, number> = { 1: 60, 2: 90, 3: 120 }; // tiles/s²
export const MAX_FALL = 20; // tiles/s
export const RUN_SPEED: Record<Level3, number> = { 1: 4, 2: 6, 3: 8 }; // tiles/s
export const JUMP_HEIGHT: Record<Level3, number> = { 1: 3, 2: 4, 3: 5 }; // tiles
export const COYOTE_STEPS = 6;
export const BUFFER_STEPS = 6;
export const JUMP_CUT = 0.5; // vy factor when jump is released while rising
export const ACCEL_TIME = 0.1; // s to top speed
export const BRAKE_TIME = 0.08; // s to standstill

/** Initial jump speed in tiles/s so that the apex reaches `height` tiles. */
export function jumpSpeed(gravity: number, height: number): number {
  return Math.sqrt(2 * gravity * height);
}

export function asLevel3(v: unknown, fallback: Level3): Level3 {
  return v === 1 || v === 2 || v === 3 ? v : fallback;
}

export const ENEMY_SPEED: Record<Level3, number> = { 1: 1.5, 2: 2.5, 3: 3.5 }; // tiles/s
export const PLATFORM_SPEED: Record<Level3, number> = { 1: 1, 2: 2, 3: 3 }; // tiles/s
export const STOMP_HEIGHT = 1.5; // tiles, apex of the bounce after stomping an enemy
