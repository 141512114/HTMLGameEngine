import type { BlockType } from '../format/types';
import type { Body, Solid } from './collide';
import type { World } from './world';

export interface Entity extends Body {
  id: string;
  type: BlockType;
  asset: string;
  anim: string;
  facing: 1 | -1;
  removed: boolean;
  solid: Solid | null; // Plattformen liefern sich selbst als Solid
  /**
   * Moving-platform hook: a platform sets this to the displacement (px) of its last update.
   * The player, resting on `solid` of such an entity, is carried by it at the start of its next update.
   */
  carry?: { dx: number; dy: number };
  update(world: World): void; // ein fester Schritt
  onPlayerTouch?(world: World, player: Entity, stomp: boolean): void;
}
