import type { BlockType, PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';

export interface BlockBehavior { create(obj: PlacedObject, world: World): Entity }

const blocks = new Map<BlockType, BlockBehavior>();

export function registerBlock(type: BlockType, b: BlockBehavior): void {
  blocks.set(type, b);
}

export function hasBlock(type: BlockType): boolean {
  return blocks.has(type);
}

export function getBlock(type: BlockType): BlockBehavior {
  const b = blocks.get(type);
  if (!b) throw new Error(`No behavior registered for block type "${type}"`);
  return b;
}
