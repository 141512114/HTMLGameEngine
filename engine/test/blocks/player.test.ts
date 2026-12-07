import { describe, expect, it } from 'vitest';
import { World } from '../../src/world/world';
import { createEmptyProject } from '../../src/format/load';
import { emptyInput, type Action, type InputState } from '../../src/core/input';
import { FixedLoop } from '../../src/core/loop';
import { COYOTE_STEPS, GRAVITY, JUMP_HEIGHT, RUN_SPEED } from '../../src/blocks/physics';
import type { Level3, ProjectFile } from '../../src/format/types';

const W = 30;
const H = 20;
const FLOOR_ROW = 15;

interface Opts { speed?: Level3; jumpHeight?: Level3; gravity?: Level3; gap?: [number, number]; playerX?: number; playerRow?: number }

function setup(o: Opts = {}): { world: World; ts: number; floorY: number } {
  const project: ProjectFile = createEmptyProject('t');
  project.settings.gravity = o.gravity ?? 2;
  const level = project.levels[0]!;
  level.widthTiles = W;
  level.heightTiles = H;
  level.tiles = new Array<string | null>(W * H).fill(null);
  for (let x = 0; x < W; x++) {
    if (o.gap && x >= o.gap[0] && x <= o.gap[1]) continue;
    level.tiles[FLOOR_ROW * W + x] = 'g';
  }
  const ts = project.settings.tileSize;
  level.objects = [{
    id: 'p', type: 'player', x: (o.playerX ?? 3) * ts, y: (o.playerRow ?? FLOOR_ROW - 1) * ts,
    props: { speed: o.speed ?? 2, jumpHeight: o.jumpHeight ?? 2, lives: 3 },
  }];
  return { world: new World(project, 0), ts, floorY: FLOOR_ROW * ts };
}

function inp(held: Action[] = [], pressed: Action[] = [], released: Action[] = []): InputState {
  return { held: new Set(held), pressed: new Set(pressed), released: new Set(released) };
}
const idle = emptyInput();

function settle(world: World): void {
  for (let i = 0; i < 5; i++) world.step(idle);
}

function runUp(world: World, steps: (i: number) => InputState, n: number): number {
  const p = world.player!;
  let minY = p.y;
  for (let i = 0; i < n; i++) { world.step(steps(i)); minY = Math.min(minY, p.y); }
  return minY;
}

describe('player run', () => {
  it('accelerates to RUN_SPEED and not instantly', () => {
    const { world, ts } = setup({ playerX: 2 });
    settle(world);
    world.step(inp(['right']));
    const target = RUN_SPEED[2] * ts;
    expect(world.player!.vx).toBeGreaterThan(0);
    expect(world.player!.vx).toBeLessThan(target);
    for (let i = 0; i < 59; i++) world.step(inp(['right']));
    expect(world.player!.vx).toBeCloseTo(target, -1);
    expect(Math.abs(world.player!.vx - target) / target).toBeLessThan(0.01);
  });
  it('brakes to a standstill', () => {
    const { world } = setup();
    settle(world);
    for (let i = 0; i < 30; i++) world.step(inp(['right']));
    for (let i = 0; i < 6; i++) world.step(idle);
    expect(world.player!.vx).toBe(0);
  });
  it('only the first player counts', () => {
    const project = createEmptyProject('t');
    const ts = project.settings.tileSize;
    project.levels[0]!.objects = [
      { id: 'a', type: 'player', x: 0, y: 0, props: {} },
      { id: 'b', type: 'player', x: ts, y: 0, props: {} },
    ];
    const world = new World(project, 0);
    expect(world.player!.id).toBe('a');
    expect(world.entities).toHaveLength(1);
  });
});

describe('player jump', () => {
  for (const p of [1, 2, 3] as const) {
    it(`apex is JUMP_HEIGHT[${p}] tiles while holding jump`, () => {
      const { world, ts, floorY } = setup({ jumpHeight: p });
      settle(world);
      const feetStart = world.player!.y + world.player!.h;
      expect(feetStart).toBeCloseTo(floorY, 3);
      const minY = runUp(world, (i) => (i === 0 ? inp(['jump'], ['jump']) : inp(['jump'])), 120);
      const height = (feetStart - (minY + world.player!.h)) / ts;
      expect(Math.abs(height - JUMP_HEIGHT[p])).toBeLessThan(0.25);
    });
  }
  it('a short tap gives less than 60% of the full jump', () => {
    const { world, ts } = setup({ jumpHeight: 3 });
    settle(world);
    const y0 = world.player!.y;
    const minY = runUp(world, (i) => (i === 0 ? inp(['jump'], ['jump']) : i === 1 ? inp([], [], ['jump']) : idle), 120);
    expect((y0 - minY) / ts).toBeLessThan(0.6 * JUMP_HEIGHT[3]);
    expect(y0 - minY).toBeGreaterThan(0);
  });
  it('uses the gravity setting', () => {
    const lo = setup({ gravity: 1 });
    const hi = setup({ gravity: 3 });
    for (const s of [lo, hi]) settle(s.world);
    const air = (s: ReturnType<typeof setup>): number => {
      let n = 0;
      s.world.step(inp(['jump'], ['jump']));
      while (s.world.player!.y + s.world.player!.h < s.floorY - 0.001 && n < 500) { s.world.step(inp(['jump'])); n++; }
      return n;
    };
    expect(GRAVITY[1]).toBeLessThan(GRAVITY[3]);
    expect(air(lo)).toBeGreaterThan(air(hi));
  });
});

describe('coyote time and jump buffer', () => {
  function offEdge(idleSteps: number): boolean {
    const { world, ts } = setup({ gap: [5, 9], playerX: 4 });
    settle(world);
    const p = world.player!;
    p.x = 6 * ts; // hang over the gap
    for (let i = 0; i < idleSteps; i++) world.step(idle);
    world.step(inp(['jump'], ['jump']));
    return p.vy < 0;
  }
  it('jumps 5 steps after leaving the edge', () => expect(offEdge(5)).toBe(true));
  it('coyote boundary follows COYOTE_STEPS', () => {
    expect(offEdge(COYOTE_STEPS - 1)).toBe(true);
    expect(offEdge(COYOTE_STEPS)).toBe(false);
  });
  it('does not jump 8 steps after leaving the edge', () => expect(offEdge(8)).toBe(false));

  function landingStep(): number {
    const { world, ts } = setup({ playerRow: 10 });
    for (let n = 1; n < 200; n++) {
      world.step(idle);
      if (world.player!.vy === 0 && world.player!.y > 10 * ts + ts / 2) return n;
    }
    throw new Error('never landed');
  }
  it('a jump pressed 5 steps before landing triggers on landing', () => {
    const land = landingStep();
    const { world } = setup({ playerRow: 10 });
    for (let n = 1; n <= land; n++) world.step(n === land - 5 ? inp(['jump'], ['jump']) : idle);
    expect(world.player!.vy).toBeLessThan(0);
  });
  it('a buffered landing jump does not allow a second jump', () => {
    const land = landingStep();
    const { world } = setup({ playerRow: 10 });
    let sounds = 0;
    let resets = 0;
    let prevVy = 0;
    for (let n = 1; n <= land + 6; n++) {
      const pressed = n === land - 5 || n > land;
      const ev = world.step(pressed ? inp(['jump'], ['jump']) : idle);
      sounds += ev.filter((e) => e.kind === 'sound' && e.name === 'jump').length;
      if (n > land && world.player!.vy < prevVy - 1) resets++;
      prevVy = world.player!.vy;
    }
    expect(sounds).toBe(1);
    expect(resets).toBe(0);
  });
  it('a jump pressed 8 steps before landing does not', () => {
    const land = landingStep();
    const { world } = setup({ playerRow: 10 });
    for (let n = 1; n <= land; n++) world.step(n === land - 8 ? inp(['jump'], ['jump']) : idle);
    expect(world.player!.vy).toBe(0);
  });
});

describe('frame rate independence', () => {
  function simulate(frame: number, frames: number): { x: number; y: number } {
    const { world } = setup({ playerX: 2 });
    let steps = 0;
    const loop = new FixedLoop(() => {
      steps++;
      world.step(inp(['right', 'jump'], steps === 20 ? ['jump'] : []));
    });
    for (let i = 0; i < frames; i++) loop.advance(frame);
    return { x: world.player!.x, y: world.player!.y };
  }
  it('60 Hz and 144 Hz end at the same position', () => {
    const a = simulate(1 / 60, 120);
    const b = simulate(1 / 144, 288);
    expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(1);
    expect(a.x).toBeGreaterThan(40);
  });
});

describe('world', () => {
  it('reports life-lost once when falling out of the level', () => {
    const { world } = setup({ gap: [0, W - 1] });
    let lost = 0;
    for (let i = 0; i < 300; i++) lost += world.step(idle).filter((e) => e.kind === 'life-lost').length;
    expect(lost).toBe(1);
  });
});
