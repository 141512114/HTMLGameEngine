import { STEP } from '../core/loop';
import type { PlacedObject } from '../format/types';
import { moveAndCollide } from '../world/collide';
import type { Entity } from '../world/entity';
import type { World } from '../world/world';
import { ENEMY_SPEED, GRAVITY, MAX_FALL, STOMP_HEIGHT, jumpSpeed } from './physics';
import { boolProp, levelProp } from './props';
import { BLOCK_SPECS } from './specs';

const HITBOX = 0.8; // of tileSize, bottom-aligned and centered

export function createEnemy(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  const speed = ENEMY_SPEED[levelProp(obj, 'speed')] * ts;
  const turnAtEdges = boolProp(obj, 'turnAtEdges');
  const gravity = GRAVITY[world.settings.gravity] * ts;
  const bounce = jumpSpeed(GRAVITY[world.settings.gravity], STOMP_HEIGHT) * ts;
  const size = ts * HITBOX;
  let dir: 1 | -1 = -1;
  let grounded = false;

  const floorAt = (w: World, px: number, py: number): boolean =>
    w.tilemap.isSolidAt(Math.floor(px / ts), Math.floor(py / ts)) ||
    w.solids().some((s) => px >= s.x && px < s.x + s.w && py >= s.y && py < s.y + s.h);

  const e: Entity = {
    id: obj.id,
    type: 'enemy',
    asset: obj.asset ?? BLOCK_SPECS.enemy.defaultAsset,
    anim: 'run',
    facing: -1,
    removed: false,
    hidden: false,
    solid: null,
    x: obj.x + (ts - size) / 2,
    y: obj.y + ts - size,
    w: size,
    h: size,
    vx: 0,
    vy: 0,
    update(w) {
      // Edge detection: the point just ahead of the leading edge and just below the feet must be solid.
      if (turnAtEdges && grounded) {
        const front = dir > 0 ? e.x + e.w + 1 : e.x - 1;
        if (!floorAt(w, front, e.y + e.h + 1)) dir = dir === 1 ? -1 : 1;
      }
      const vy0 = e.vy;
      e.vy = Math.min(MAX_FALL * ts, e.vy + gravity * STEP);
      const res = moveAndCollide(
        e,
        dir * speed * STEP,
        ((vy0 + e.vy) / 2) * STEP,
        w.tilemap,
        w.solids(),
      );
      grounded = res.onGround;
      if (res.hitLeft || res.hitRight) dir = dir === 1 ? -1 : 1;
      e.vx = dir * speed;
      e.facing = dir;
      if (e.y > w.tilemap.heightPx) e.removed = true; // fell out of the level
    },
    onPlayerTouch(w, player, stomp) {
      if (stomp) {
        e.removed = true;
        player.vy = -bounce;
        w.emit({ kind: 'sound', name: 'stomp' });
      } else {
        w.die();
      }
    },
  };
  return e;
}
