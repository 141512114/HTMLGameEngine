import type { PlacedObject } from '../format/types';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { BLOCK_SPECS } from './specs';

export function createGoal(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  let reached = false; // once per level instance
  return {
    id: obj.id,
    type: 'goal',
    asset: obj.asset ?? BLOCK_SPECS.goal.defaultAsset,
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
    onPlayerTouch(w) {
      if (reached) return;
      reached = true;
      w.emit({ kind: 'level-complete' });
      w.emit({ kind: 'sound', name: 'goal' });
    },
  };
}
