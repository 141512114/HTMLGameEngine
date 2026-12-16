import type { PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { BLOCK_SPECS } from './specs';

/** Purely visual: no collision, no events. The `layer` prop is read by the renderer from the placed object. */
export function createDeco(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  return {
    id: obj.id,
    type: 'deco',
    asset: obj.asset ?? BLOCK_SPECS.deco.defaultAsset,
    anim: 'idle',
    facing: 1,
    removed: false,
    hidden: false,
    solid: null,
    x: obj.x,
    y: obj.y,
    w: ts,
    h: ts,
    vx: 0,
    vy: 0,
    update() {},
  };
}
