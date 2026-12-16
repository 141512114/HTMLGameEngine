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
  hidden: boolean; // invisible and inert; rules flip it at runtime
  solid: Solid | null; // Plattformen liefern sich selbst als Solid
  update(world: World): void; // ein fester Schritt
  onPlayerTouch?(world: World, player: Entity, stomp: boolean): void;
}
