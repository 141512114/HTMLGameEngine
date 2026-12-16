import { STEP } from '../core/loop';
import type { PlacedObject } from '../format/types';
import { moveAndCollide, type Solid } from '../world/collide';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { PLATFORM_SPEED } from './physics';
import { boolProp, levelProp, numProp, strProp } from './props';
import { BLOCK_SPECS } from './specs';

const HEIGHT = 0.5; // of tileSize; sits at the top of its cell (width = widthTiles tiles)
const RIDER_TOLERANCE = 1.5; // px: the player counts as standing on the platform within this distance

/** Triangle wave: 0 -> distance -> 0 for a travelled path length `s`. */
function pingPong(s: number, distance: number): number {
  const m = s % (2 * distance);
  return m <= distance ? m : 2 * distance - m;
}

export function createPlatform(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  const move = strProp(obj, 'move');
  const distance = numProp(obj, 'distanceTiles') * ts;
  const speed = PLATFORM_SPEED[levelProp(obj, 'speed')] * ts;
  const startX = obj.x;
  const startY = obj.y;
  const solid: Solid = {
    x: obj.x,
    y: obj.y,
    w: numProp(obj, 'widthTiles') * ts,
    h: ts * HEIGHT,
    oneWay: boolProp(obj, 'oneWay'),
  };
  let travelled = 0;

  const e: Entity = {
    id: obj.id,
    type: 'platform',
    asset: obj.asset ?? BLOCK_SPECS.platform.defaultAsset,
    anim: 'idle',
    facing: 1,
    removed: false,
    hidden: false,
    solid,
    x: solid.x,
    y: solid.y,
    w: solid.w,
    h: solid.h,
    vx: 0,
    vy: 0,
    update(w) {
      if (move === 'none') return;
      const player = w.player;
      // Rider: standing on top before the move (decided before the platform moves).
      const rides =
        player !== null &&
        player.vy >= 0 &&
        player.x < solid.x + solid.w &&
        player.x + player.w > solid.x &&
        Math.abs(player.y + player.h - solid.y) <= RIDER_TOLERANCE;

      travelled += speed * STEP;
      const off = pingPong(travelled, distance);
      const nx = move === 'horizontal' ? startX + off : startX;
      const ny = move === 'vertical' ? startY + off : startY;
      const dx = nx - solid.x;
      const dy = ny - solid.y;
      solid.x = e.x = nx;
      solid.y = e.y = ny;
      e.vx = dx / STEP;
      e.vy = dy / STEP;

      if (!player) return;
      // Carried in the same step (the platform updates after the player), so there is no lag.
      // A non-rider the solid now overlaps is pushed along (instead of being left inside it).
      const inside =
        !solid.oneWay &&
        player.x < solid.x + solid.w &&
        player.x + player.w > solid.x &&
        player.y < solid.y + solid.h &&
        player.y + player.h > solid.y;
      if (rides || inside) moveAndCollide(player, dx, dy, w.tilemap, w.solids());
    },
  };
  return e;
}
