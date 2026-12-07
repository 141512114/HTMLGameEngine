import type { BlockType, PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { createPlayer } from './player';
import { BLOCK_SPECS, type BlockSpec } from './specs';

export interface BlockDef { spec: BlockSpec; create(obj: PlacedObject, world: World): Entity }

/** Static table of all blocks with behavior; Task 6 adds the rest. Types missing here are skipped by World. */
export const BLOCKS: Partial<Record<BlockType, BlockDef>> = {
  player: { spec: BLOCK_SPECS.player, create: createPlayer },
};
