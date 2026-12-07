import { BLOCK_SPECS } from './specs';
import { registerBlock } from './registry';
import {
  ACCEL_TIME, BRAKE_TIME, BUFFER_STEPS, COYOTE_STEPS, GRAVITY, JUMP_CUT, JUMP_HEIGHT, MAX_FALL, RUN_SPEED,
  asLevel3, jumpSpeed,
} from './physics';
import { STEP } from '../core/loop';
import { moveAndCollide, type Solid } from '../world/collide';
import type { Entity } from '../world/entity';
import type { Level3, PlacedObject } from '../format/types';
import type { World } from '../world/world';

const HITBOX_W = 0.7; // of tileSize
const HITBOX_H = 0.9;

function level3Prop(obj: PlacedObject, key: string, fallback: Level3): Level3 {
  return asLevel3(obj.props[key], fallback);
}

function create(obj: PlacedObject, world: World): Entity {
  const ts = world.settings.tileSize;
  const defaults = BLOCK_SPECS.player.props;
  const defOf = (k: string): Level3 => asLevel3(defaults.find((p) => p.key === k)?.default, 2);
  const runSpeed = RUN_SPEED[level3Prop(obj, 'speed', defOf('speed'))] * ts;
  const gravity = GRAVITY[world.settings.gravity] * ts;
  const jumpHeight = JUMP_HEIGHT[level3Prop(obj, 'jumpHeight', defOf('jumpHeight'))];
  const jumpV = jumpSpeed(GRAVITY[world.settings.gravity], jumpHeight) * ts;
  const maxFall = MAX_FALL * ts;
  const accel = runSpeed / ACCEL_TIME;
  const brake = runSpeed / BRAKE_TIME;

  let coyote = 0;
  let buffer = 0;
  let jumping = false; // rising from a jump (enables the variable-height cut)
  let grounded = false;
  let ground: Solid | null = null;

  const w = ts * HITBOX_W;
  const h = ts * HITBOX_H;
  const e: Entity = {
    id: obj.id, type: 'player', asset: obj.asset ?? BLOCK_SPECS.player.defaultAsset, anim: 'idle', facing: 1,
    removed: false, solid: null,
    x: obj.x + (ts - w) / 2, y: obj.y + ts - h, w, h, vx: 0, vy: 0,
    update(world) {
      const input = world.input;

      // Carried by a moving platform it stood on (see Entity.carry).
      if (ground) {
        const platform = world.entities.find((o) => o.solid === ground);
        if (platform?.carry) moveAndCollide(e, platform.carry.dx, platform.carry.dy, world.tilemap, world.solids());
      }

      coyote = grounded ? COYOTE_STEPS : Math.max(0, coyote - 1);
      buffer = input.pressed.has('jump') ? BUFFER_STEPS : Math.max(0, buffer - 1);
      const jump = (): void => {
        e.vy = -jumpV;
        jumping = true;
        coyote = 0;
        buffer = 0;
        world.emit({ kind: 'sound', name: 'jump' });
      };
      if (buffer > 0 && coyote > 0) jump();

      // Horizontal: accelerate towards the target speed, brake when idle or reversing.
      const dir = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
      if (dir !== 0) e.facing = dir > 0 ? 1 : -1;
      const target = dir * runSpeed;
      const rate = dir === 0 || Math.sign(e.vx) === -dir ? brake : accel;
      const dv = rate * STEP;
      e.vx = Math.abs(target - e.vx) <= dv ? target : e.vx + Math.sign(target - e.vx) * dv;

      // Variable jump height: releasing while rising cuts the speed once.
      if (jumping && e.vy < 0 && !input.held.has('jump')) {
        e.vy *= JUMP_CUT;
        jumping = false;
      }

      // Vertical: exact integration of constant gravity (average velocity), so the apex does not depend on the step.
      const vy0 = e.vy;
      e.vy = Math.min(maxFall, e.vy + gravity * STEP);
      const res = moveAndCollide(e, e.vx * STEP, ((vy0 + e.vy) / 2) * STEP, world.tilemap, world.solids());
      if (e.vy >= 0) jumping = false;
      grounded = res.onGround;
      ground = res.groundSolid;
      if (res.onGround && buffer > 0) {
        jump(); // buffered press: jump on the landing step
        grounded = false; // already rising: no coyote refill, no second jump
      }

      e.anim = !grounded ? (e.vy < 0 ? 'jump' : 'fall') : Math.abs(e.vx) > 1 ? 'run' : 'idle';
    },
  };
  return e;
}

registerBlock('player', { create });
