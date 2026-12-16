import type { BlockType, PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { createCoin } from './coin';
import { createDeco } from './deco';
import { createDoor } from './door';
import { createEnemy } from './enemy';
import { createGoal } from './goal';
import { createPlatform } from './platform';
import { createPlayer } from './player';
import { createSpikes } from './spikes';
import { BLOCK_SPECS, type BlockSpec } from './specs';

export interface BlockDef {
  spec: BlockSpec;
  create(obj: PlacedObject, world: World): Entity;
}

/** Static table of all blocks with behavior. Types missing here are skipped by World. */
export const BLOCKS: Partial<Record<BlockType, BlockDef>> = {
  player: { spec: BLOCK_SPECS.player, create: createPlayer },
  platform: { spec: BLOCK_SPECS.platform, create: createPlatform },
  coin: { spec: BLOCK_SPECS.coin, create: createCoin },
  enemy: { spec: BLOCK_SPECS.enemy, create: createEnemy },
  spikes: { spec: BLOCK_SPECS.spikes, create: createSpikes },
  goal: { spec: BLOCK_SPECS.goal, create: createGoal },
  door: { spec: BLOCK_SPECS.door, create: createDoor },
  deco: { spec: BLOCK_SPECS.deco, create: createDeco },
};
