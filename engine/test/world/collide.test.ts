import { describe, expect, it } from 'vitest';
import { Tilemap } from '../../src/world/tilemap';
import { moveAndCollide, type Body, type Solid } from '../../src/world/collide';
import type { Level } from '../../src/format/types';

const TS = 18;

// 10 x 6 tiles; floor on row 5; wall column 7 on rows 3-4; ceiling block at (2,1).
function makeLevel(): Level {
  const w = 10;
  const h = 6;
  const tiles: (string | null)[] = new Array<string | null>(w * h).fill(null);
  for (let x = 0; x < w; x++) tiles[5 * w + x] = 'g';
  tiles[3 * w + 7] = 'g';
  tiles[4 * w + 7] = 'g';
  tiles[1 * w + 2] = 'g';
  return {
    id: 'l',
    name: 'l',
    widthTiles: w,
    heightTiles: h,
    tiles,
    objects: [],
    background: null,
    music: null,
    rules: [],
  };
}

const map = new Tilemap(makeLevel(), TS);
const body = (x: number, y: number, vx = 0, vy = 0): Body => ({ x, y, w: 12, h: 16, vx, vy });

describe('Tilemap', () => {
  it('knows its pixel size and solid tiles', () => {
    expect(map.widthPx).toBe(180);
    expect(map.heightPx).toBe(108);
    expect(map.isSolidAt(0, 5)).toBe(true);
    expect(map.isSolidAt(0, 4)).toBe(false);
  });
  it('treats left/right/top outside as solid, below as open', () => {
    expect(map.isSolidAt(-1, 2)).toBe(true);
    expect(map.isSolidAt(10, 2)).toBe(true);
    expect(map.isSolidAt(3, -1)).toBe(true);
    expect(map.isSolidAt(3, 6)).toBe(false);
  });
});

describe('moveAndCollide', () => {
  it('lands on the floor flush', () => {
    const b = body(20, 70, 0, 100);
    const r = moveAndCollide(b, 0, 10, map, []);
    expect(r.onGround).toBe(true);
    expect(b.y + b.h).toBe(5 * TS);
    expect(b.vy).toBe(0);
  });

  it('keeps onGround when standing still', () => {
    const b = body(20, 5 * TS - 16);
    expect(moveAndCollide(b, 0, 0, map, []).onGround).toBe(true);
  });

  it('stops at a wall on the right', () => {
    const b = body(100, 3 * TS, 50, 0);
    const r = moveAndCollide(b, 30, 0, map, []);
    expect(r.hitRight).toBe(true);
    expect(b.x + b.w).toBe(7 * TS);
    expect(b.vx).toBe(0);
  });

  it('stops at a wall on the left (level edge)', () => {
    const b = body(3, 3 * TS, -50, 0);
    const r = moveAndCollide(b, -10, 0, map, []);
    expect(r.hitLeft).toBe(true);
    expect(b.x).toBe(0);
  });

  it('hits the ceiling when jumping', () => {
    const b = body(2 * TS + 1, 2 * TS + 4, 0, -200);
    const r = moveAndCollide(b, 0, -10, map, []);
    expect(r.hitTop).toBe(true);
    expect(b.y).toBe(2 * TS);
    expect(b.vy).toBe(0);
  });

  it('one-way platform: pass from below, land from above', () => {
    const plat: Solid = { x: 0, y: 60, w: 60, h: 6, oneWay: true };
    const up = body(20, 62, 0, -100);
    const r1 = moveAndCollide(up, 0, -10, map, [plat]);
    expect(r1.hitTop).toBe(false);
    expect(up.y).toBe(52);

    const down = body(20, 40, 0, 100);
    const r2 = moveAndCollide(down, 0, 10, map, [plat]);
    expect(r2.onGround).toBe(true);
    expect(r2.groundSolid).toBe(plat);
    expect(down.y + down.h).toBe(60);
  });

  it('one-way platform does not catch a body already below its top', () => {
    const plat: Solid = { x: 0, y: 60, w: 60, h: 6, oneWay: true };
    const b = body(20, 50, 0, 100); // bottom 66 > top 60
    const r = moveAndCollide(b, 0, 3, map, [plat]);
    expect(r.onGround).toBe(false);
  });

  it('standing on a solid keeps groundSolid with dy = 0', () => {
    const plat: Solid = { x: 0, y: 60, w: 60, h: 6, oneWay: false };
    const b = body(20, 44);
    const r = moveAndCollide(b, 0, 0, map, [plat]);
    expect(r.onGround).toBe(true);
    expect(r.groundSolid).toBe(plat);
  });

  it('does not tunnel with dy = 0.9 tile per step', () => {
    const b = body(20, 10, 0, 0);
    let landed = false;
    for (let i = 0; i < 20 && !landed; i++)
      landed = moveAndCollide(b, 0, TS * 0.9, map, []).onGround;
    expect(landed).toBe(true);
    expect(b.y + b.h).toBe(5 * TS);
  });

  it('does not tunnel with a delta bigger than a tile', () => {
    const b = body(20, 40);
    const r = moveAndCollide(b, 0, TS * 3, map, []);
    expect(r.onGround).toBe(true);
    expect(b.y + b.h).toBe(5 * TS);
  });

  it('has no floor below the level', () => {
    const b = body(20, 5 * TS + 10, 0, 100); // already beneath the floor tiles' top? use open column
    const open = new Tilemap(
      { ...makeLevel(), tiles: makeLevel().tiles.map((t, i) => (i >= 50 ? null : t)) },
      TS,
    );
    const r = moveAndCollide(b, 0, 200, open, []);
    expect(r.onGround).toBe(false);
    expect(b.y).toBeCloseTo(5 * TS + 210, 6);
  });
});
