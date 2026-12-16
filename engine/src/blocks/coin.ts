import type { PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { numProp } from './props';
import { BLOCK_SPECS } from './specs';

const SIZE = 0.6; // of tileSize, centered in the cell

export function createCoin(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  const size = ts * SIZE;
  const points = numProp(obj, 'points');
  const e: Entity = {
    id: obj.id,
    type: 'coin',
    asset: obj.asset ?? BLOCK_SPECS.coin.defaultAsset,
    anim: 'idle',
    facing: 1,
    removed: false,
    hidden: false,
    solid: null,
    x: obj.x + (ts - size) / 2,
    y: obj.y + (ts - size) / 2,
    w: size,
    h: size,
    vx: 0,
    vy: 0,
    update() {},
    onPlayerTouch(w) {
      e.removed = true;
      w.emit({ kind: 'coin', points });
      w.emit({ kind: 'sound', name: 'coin' });
    },
  };
  return e;
}
