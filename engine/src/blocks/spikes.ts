import type { PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { BLOCK_SPECS } from './specs';

const W = 0.8; // of tileSize, centered
const H = 0.5; // bottom half of the cell

export function createSpikes(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  return {
    id: obj.id, type: 'spikes', asset: obj.asset ?? BLOCK_SPECS.spikes.defaultAsset, anim: 'idle', facing: 1,
    removed: false, solid: null,
    x: obj.x + (ts * (1 - W)) / 2, y: obj.y + ts * (1 - H), w: ts * W, h: ts * H, vx: 0, vy: 0,
    update() {},
    onPlayerTouch(w) {
      w.emit({ kind: 'life-lost' });
      w.emit({ kind: 'sound', name: 'hit' });
    },
  };
}
