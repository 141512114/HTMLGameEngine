import type { PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { BLOCK_SPECS } from './specs';

/** A full-tile static solid; rules hide it to open the way. */
export function createDoor(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  return {
    id: obj.id,
    type: 'door',
    asset: obj.asset ?? BLOCK_SPECS.door.defaultAsset,
    anim: 'idle',
    facing: 1,
    removed: false,
    hidden: false,
    solid: { x: obj.x, y: obj.y, w: ts, h: ts, oneWay: false },
    x: obj.x,
    y: obj.y,
    w: ts,
    h: ts,
    vx: 0,
    vy: 0,
    update() {},
  };
}
