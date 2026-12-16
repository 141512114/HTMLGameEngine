import { describe, expect, it } from 'vitest';
import { World, type GameEvent } from '../../src/world/world';
import { createEmptyProject } from '../../src/format/load';
import { emptyInput, type Action, type InputState } from '../../src/core/input';
import { ENEMY_SPEED, PLATFORM_SPEED } from '../../src/blocks/physics';
import type { PlacedObject } from '../../src/format/types';

const W = 30;
const H = 20;
const FLOOR = 15;

type Obj = Omit<PlacedObject, 'x' | 'y'> & { tx: number; ty: number };
interface Opts {
  gap?: [number, number];
  walls?: [number, number][];
  player?: [number, number] | null;
  jumpHeight?: number;
}

function setup(objs: Obj[], o: Opts = {}): { world: World; ts: number } {
  const project = createEmptyProject('t');
  const ts = project.settings.tileSize;
  const level = project.levels[0]!;
  level.widthTiles = W;
  level.heightTiles = H;
  level.tiles = new Array<string | null>(W * H).fill(null);
  for (let x = 0; x < W; x++) {
    if (o.gap && x >= o.gap[0] && x <= o.gap[1]) continue;
    level.tiles[FLOOR * W + x] = 'g';
  }
  for (const [x, y] of o.walls ?? []) level.tiles[y * W + x] = 'g';
  const pl: [number, number] | null = o.player === undefined ? [3, FLOOR - 1] : o.player;
  level.objects = objs.map(({ tx, ty, ...rest }) => ({ ...rest, x: tx * ts, y: ty * ts }));
  if (pl)
    level.objects.unshift({
      id: 'p',
      type: 'player',
      x: pl[0] * ts,
      y: pl[1] * ts,
      props: { jumpHeight: o.jumpHeight ?? 2 },
    });
  return { world: new World(project, 0), ts };
}

const idle = emptyInput();
function inp(held: Action[] = [], pressed: Action[] = []): InputState {
  return { held: new Set(held), pressed: new Set(pressed) };
}
function run(world: World, n: number, input: InputState = idle): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < n; i++) all.push(...world.step(input));
  return all;
}
const find = (world: World, id: string) => world.entities.find((e) => e.id === id);

describe('coin', () => {
  it('is collected with points and sound, then removed', () => {
    const { world } = setup([
      { id: 'c', type: 'coin', tx: 3, ty: FLOOR - 1, props: { points: 25 } },
    ]);
    const ev = run(world, 3);
    expect(ev).toContainEqual({ kind: 'coin', points: 25 });
    expect(ev).toContainEqual({ kind: 'sound', name: 'coin' });
    expect(ev.filter((e) => e.kind === 'coin')).toHaveLength(1);
    expect(find(world, 'c')).toBeUndefined();
  });
  it('is not collected when far away', () => {
    const { world } = setup([
      { id: 'c', type: 'coin', tx: 10, ty: FLOOR - 1, props: { points: 10 } },
    ]);
    expect(run(world, 5)).toEqual([]);
    expect(find(world, 'c')).toBeDefined();
  });
});

describe('door', () => {
  // corridor: ceiling above the door cell, so the player cannot jump over it
  const corridor = (hidden: boolean) =>
    setup([{ id: 'd', type: 'door', tx: 6, ty: FLOOR - 1, props: { hidden } }], {
      walls: Array.from({ length: 12 }, (_, i) => [i, FLOOR - 2] as [number, number]),
    });
  it('door blocks the player', () => {
    const { world, ts } = corridor(false);
    run(world, 120, inp(['right']));
    expect(world.player!.x + world.player!.w).toBeLessThanOrEqual(6 * ts + 0.01);
    expect(world.player!.x).toBeGreaterThan(3 * ts);
  });
  it('hidden door does not block', () => {
    const { world, ts } = corridor(true);
    run(world, 120, inp(['right']));
    expect(world.player!.x).toBeGreaterThan(7 * ts);
  });
});

describe('hidden', () => {
  it('hidden platform does not block', () => {
    const { world, ts } = setup([
      {
        id: 'pf',
        type: 'platform',
        tx: 3,
        ty: FLOOR - 3,
        props: { width: 3, motion: 'none', hidden: true },
      },
    ]);
    // the player starts above the platform; a visible one would catch it
    world.player!.y = (FLOOR - 6) * ts;
    run(world, 40);
    expect(world.player!.y + world.player!.h).toBeGreaterThan((FLOOR - 3) * ts + ts);
  });
  it('hidden coin is not collected', () => {
    const { world } = setup([
      { id: 'c', type: 'coin', tx: 3, ty: FLOOR - 1, props: { points: 25, hidden: true } },
    ]);
    expect(run(world, 3).filter((e) => e.kind === 'coin')).toHaveLength(0);
    expect(find(world, 'c')).toBeDefined();
  });
  it('hidden enemy does not hurt', () => {
    const { world } = setup([
      {
        id: 'e',
        type: 'enemy',
        tx: 3,
        ty: FLOOR - 1,
        props: { speed: 1, turnAtEdges: true, hidden: true },
      },
    ]);
    expect(run(world, 10).some((e) => e.kind === 'life-lost')).toBe(false);
  });
  it('shows up again when hidden is cleared', () => {
    const { world } = setup([
      { id: 'c', type: 'coin', tx: 3, ty: FLOOR - 1, props: { points: 25, hidden: true } },
    ]);
    run(world, 2);
    find(world, 'c')!.hidden = false;
    expect(run(world, 2).filter((e) => e.kind === 'coin')).toHaveLength(1);
  });
});

describe('enemy', () => {
  const enemy = (tx: number, props = {}): Obj => ({
    id: 'e',
    type: 'enemy',
    tx,
    ty: FLOOR - 1,
    props: { speed: 2, turnAtEdges: true, ...props },
  });

  it('walks at ENEMY_SPEED', () => {
    const { world, ts } = setup([enemy(15)], { player: [1, FLOOR - 1] });
    run(world, 2);
    const x0 = find(world, 'e')!.x;
    run(world, 60);
    expect(Math.abs(find(world, 'e')!.x - x0)).toBeCloseTo(ENEMY_SPEED[2] * ts, 0);
  });
  it('turns at a wall', () => {
    const { world, ts } = setup([enemy(15)], {
      player: [1, FLOOR - 1],
      walls: [
        [13, FLOOR - 1],
        [17, FLOOR - 1],
      ],
    });
    const e = find(world, 'e')!;
    const xs: number[] = [];
    for (let i = 0; i < 240; i++) {
      world.step(idle);
      xs.push(e.x);
    }
    // walls occupy columns 13 and 17: the enemy stays strictly between them
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(14 * ts - 1e-6);
    expect(Math.max(...xs) + e.w).toBeLessThanOrEqual(17 * ts + 1e-6);
    expect(xs[xs.length - 1]).not.toBe(xs[0]);
    // moved both left and right
    let left = false,
      right = false;
    for (let i = 1; i < xs.length; i++) {
      if (xs[i]! < xs[i - 1]!) left = true;
      if (xs[i]! > xs[i - 1]!) right = true;
    }
    expect(left && right).toBe(true);
  });
  it('turns at an edge with turnAtEdges and stays on the floor', () => {
    const { world, ts } = setup([enemy(10)], { player: [1, FLOOR - 1], gap: [0, 8] });
    // floor only from column 9 on; the enemy must never go left of it
    for (let i = 0; i < 400; i++) {
      world.step(idle);
      expect(find(world, 'e')!.y + find(world, 'e')!.h).toBeLessThanOrEqual(FLOOR * ts + 0.01);
    }
    expect(find(world, 'e')!.x + find(world, 'e')!.w).toBeGreaterThan(9 * ts);
  });
  it('falls off the edge without turnAtEdges', () => {
    const { world, ts } = setup([enemy(10, { turnAtEdges: false })], {
      player: [25, FLOOR - 1],
      gap: [0, 8],
    });
    run(world, 300);
    const e = find(world, 'e');
    expect(e === undefined || e.y > FLOOR * ts).toBe(true);
  });
  it('is stomped from above: removed, player bounces, sound stomp', () => {
    const { world } = setup(
      [{ ...enemy(10, { speed: 1 }), props: { speed: 1, turnAtEdges: true } }],
      { player: [10, FLOOR - 5] },
    );
    const ev = run(world, 90);
    expect(ev).toContainEqual({ kind: 'sound', name: 'stomp' });
    expect(ev.some((e) => e.kind === 'life-lost')).toBe(false);
    expect(find(world, 'e')).toBeUndefined();
  });
  it('bounces the player upwards on a stomp', () => {
    const { world } = setup([enemy(10)], { player: [10, FLOOR - 5] });
    let bounced = false;
    for (let i = 0; i < 90 && !bounced; i++) {
      const ev = world.step(idle);
      if (ev.some((e) => e.kind === 'sound' && e.name === 'stomp')) {
        bounced = true;
        expect(world.player!.vy).toBeLessThan(0);
      }
    }
    expect(bounced).toBe(true);
  });
  it('a side touch costs a life', () => {
    const { world } = setup([enemy(8, { speed: 1 })], { player: [3, FLOOR - 1] });
    const ev = run(world, 200, inp(['right']));
    expect(ev).toContainEqual({ kind: 'life-lost' });
    expect(ev).toContainEqual({ kind: 'sound', name: 'hit' });
  });
});

describe('spikes, goal, deco', () => {
  it('spikes cost a life', () => {
    const { world } = setup([{ id: 's', type: 'spikes', tx: 3, ty: FLOOR - 1, props: {} }]);
    const ev = run(world, 3);
    expect(ev).toContainEqual({ kind: 'life-lost' });
    expect(ev).toContainEqual({ kind: 'sound', name: 'hit' });
  });
  it('standing on spikes loses a life exactly once', () => {
    const { world } = setup([{ id: 's', type: 'spikes', tx: 3, ty: FLOOR - 1, props: {} }]);
    const ev = run(world, 30);
    expect(ev.filter((e) => e.kind === 'life-lost')).toHaveLength(1);
    expect(ev.filter((e) => e.kind === 'sound' && e.name === 'hit')).toHaveLength(1);
  });
  it('several hazards in the same step lose a life exactly once', () => {
    const { world } = setup([
      { id: 's1', type: 'spikes', tx: 3, ty: FLOOR - 1, props: {} },
      { id: 's2', type: 'spikes', tx: 3, ty: FLOOR - 1, props: {} },
      { id: 'e', type: 'enemy', tx: 3, ty: FLOOR - 1, props: { speed: 1, turnAtEdges: true } },
    ]);
    const ev = run(world, 30);
    expect(ev.filter((e) => e.kind === 'life-lost')).toHaveLength(1);
    expect(ev.filter((e) => e.kind === 'sound' && e.name === 'hit')).toHaveLength(1);
  });
  it('goal completes the level only once while the player stays', () => {
    const { world } = setup([{ id: 'g', type: 'goal', tx: 3, ty: FLOOR - 1, props: {} }]);
    const ev = run(world, 30);
    expect(ev.filter((e) => e.kind === 'level-complete')).toHaveLength(1);
    expect(ev).toContainEqual({ kind: 'sound', name: 'goal' });
  });
  it('deco has no events and is not solid', () => {
    const { world, ts } = setup([
      { id: 'd', type: 'deco', tx: 3, ty: FLOOR - 1, props: { layer: 'back' } },
    ]);
    expect(run(world, 30)).toEqual([]);
    expect(find(world, 'd')!.solid).toBeNull();
    expect(world.player!.y).toBeCloseTo(FLOOR * ts - world.player!.h, 5);
  });
});

describe('platform', () => {
  const plat = (tx: number, ty: number, props: Record<string, number | boolean | string>): Obj => ({
    id: 'pf',
    type: 'platform',
    tx,
    ty,
    props: { widthTiles: 3, oneWay: false, move: 'none', distanceTiles: 4, speed: 2, ...props },
  });

  it('is solid from below when oneWay is false', () => {
    const { world } = setup([plat(3, FLOOR - 4, {})], { player: [4, FLOOR - 1] });
    const pf = find(world, 'pf')!;
    run(world, 5);
    run(world, 30, inp(['left'], ['jump']));
    const p = world.player!;
    expect(p.y).toBeGreaterThanOrEqual(pf.y + pf.h - 0.01);
  });
  it('lets the player jump through from below when oneWay is true, and land on it', () => {
    const { world } = setup([plat(3, FLOOR - 3, { oneWay: true })], {
      player: [4, FLOOR - 1],
      jumpHeight: 3,
    });
    const pf = find(world, 'pf')!;
    run(world, 5);
    let minY = Infinity;
    for (let i = 0; i < 90; i++) {
      world.step(i === 0 ? inp(['jump'], ['jump']) : inp(['jump']));
      minY = Math.min(minY, world.player!.y);
    }
    expect(minY).toBeLessThan(pf.y);
    expect(world.player!.y + world.player!.h).toBeCloseTo(pf.y, 3);
  });
  it('oscillates horizontally between start and start + distance', () => {
    const { world, ts } = setup([plat(5, FLOOR - 5, { move: 'horizontal', distanceTiles: 4 })], {
      player: null,
    });
    const pf = find(world, 'pf')!;
    const x0 = pf.x;
    const xs: number[] = [];
    for (let i = 0; i < 600; i++) {
      world.step(idle);
      xs.push(pf.x);
    }
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(x0 - 1e-6);
    expect(Math.max(...xs)).toBeCloseTo(x0 + 4 * ts, 0);
    expect(Math.min(...xs.slice(300))).toBeLessThan(x0 + ts); // came back
    expect(xs[59]! - x0).toBeCloseTo(PLATFORM_SPEED[2] * ts - (x0 - x0), 0);
  });
  it('carries a standing player horizontally', () => {
    const { world } = setup([plat(3, FLOOR - 2, { move: 'horizontal', distanceTiles: 8 })], {
      player: [4, FLOOR - 4],
    });
    const pf = find(world, 'pf')!;
    run(world, 20);
    const p = world.player!;
    const off0 = p.x - pf.x;
    const px0 = p.x;
    run(world, 60);
    expect(p.x - px0).toBeGreaterThan(10);
    expect(p.x - pf.x).toBeCloseTo(off0, 5);
    expect(p.y + p.h).toBeCloseTo(pf.y, 3);
  });
  it('keeps a player on a fast vertical platform through direction reversals', () => {
    const { world } = setup(
      [plat(3, FLOOR - 8, { move: 'vertical', distanceTiles: 5, speed: 3, widthTiles: 3 })],
      { player: [4, FLOOR - 11] },
    );
    const pf = find(world, 'pf')!;
    const p = world.player!;
    run(world, 30);
    let offGround = 0;
    let reversals = 0;
    let lastDir = 0;
    let prevY = pf.y;
    for (let i = 0; i < 1200; i++) {
      world.step(idle);
      const dir = Math.sign(pf.y - prevY);
      if (dir !== 0 && lastDir !== 0 && dir !== lastDir) reversals++;
      if (dir !== 0) lastDir = dir;
      prevY = pf.y;
      // never inside, never detached
      expect(p.y + p.h).toBeLessThanOrEqual(pf.y + 0.01);
      if (Math.abs(p.y + p.h - pf.y) > 0.01) offGround++;
    }
    expect(reversals).toBeGreaterThanOrEqual(4);
    expect(offGround).toBe(0);
  });
  it('does not trap a standing player when a platform moves into it sideways', () => {
    const { world } = setup(
      [plat(1, FLOOR - 1, { move: 'horizontal', distanceTiles: 8, widthTiles: 2, speed: 3 })],
      { player: [8, FLOOR - 1] },
    );
    const pf = find(world, 'pf')!;
    const p = world.player!;
    for (let i = 0; i < 400; i++) {
      world.step(idle);
      const overlap =
        p.x < pf.x + pf.w - 0.01 &&
        p.x + p.w > pf.x + 0.01 &&
        p.y < pf.y + pf.h - 0.01 &&
        p.y + p.h > pf.y + 0.01;
      expect(overlap).toBe(false);
    }
  });
  it('does not trap a player when a platform rises into it from below', () => {
    const { world } = setup(
      [plat(3, FLOOR - 1, { move: 'vertical', distanceTiles: 6, widthTiles: 3, speed: 3 })],
      { player: [4, FLOOR - 3] },
    );
    const pf = find(world, 'pf')!;
    const p = world.player!;
    for (let i = 0; i < 600; i++) {
      world.step(idle);
      const overlap =
        p.x < pf.x + pf.w - 0.01 &&
        p.x + p.w > pf.x + 0.01 &&
        p.y < pf.y + pf.h - 0.01 &&
        p.y + p.h > pf.y + 0.01;
      expect(overlap).toBe(false);
    }
  });
});
