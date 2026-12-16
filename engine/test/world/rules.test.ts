import { describe, expect, it } from 'vitest';
import { TILE_SIZE } from '../../src/assets/manifest';
import { createEmptyProject } from '../../src/format/load';
import { emptyInput } from '../../src/core/input';
import type { PlacedObject, Rule } from '../../src/format/types';
import { World, type GameEvent } from '../../src/world/world';

const W = 30;
const H = 15;
const FLOOR_ROW = 10;
const TS = TILE_SIZE;

function obj(id: string, type: PlacedObject['type'], x: number, props = {}): PlacedObject {
  return { id, type, x: x * TS, y: (FLOOR_ROW - 1) * TS, props };
}
const player = (x = 3): PlacedObject =>
  obj('p', 'player', x, { speed: 2, jumpHeight: 2, lives: 3 });
const coin = (id: string, x: number, hidden = false): PlacedObject =>
  obj(id, 'coin', x, { points: 10, ...(hidden ? { hidden: true } : {}) });

function world(
  objects: PlacedObject[],
  rules: Rule[],
  otherLevelObjects: PlacedObject[] = [],
): World {
  const p = createEmptyProject('t');
  const tiles: (string | null)[] = new Array<string | null>(W * H).fill(null);
  for (let x = 0; x < W; x++) tiles[FLOOR_ROW * W + x] = 'g';
  p.levels = [
    {
      id: 'l',
      name: 'l',
      widthTiles: W,
      heightTiles: H,
      tiles,
      objects,
      background: null,
      music: null,
      rules,
    },
  ];
  p.levels.push({ ...p.levels[0]!, id: 'm', objects: otherLevelObjects, rules: [] });
  return new World(p, 0);
}
const rule = (id: string, when: Rule['when'], then: Rule['then']): Rule => ({ id, when, then });
const kinds = (ev: GameEvent[]): string[] => ev.map((e) => e.kind);
const count = (ev: GameEvent[], kind: string): number => ev.filter((e) => e.kind === kind).length;
const step = (w: World): GameEvent[] => w.step(emptyInput());
function stepUntil(w: World, pred: (ev: GameEvent[]) => boolean, max = 60): GameEvent[][] {
  const all: GameEvent[][] = [];
  for (let i = 0; i < max; i++) {
    const ev = step(w);
    all.push(ev);
    if (pred(ev)) break;
  }
  return all;
}
function moveTo(w: World, tx: number): void {
  if (w.player) w.player.x = tx * TS;
}
const solidIds = (w: World): string[] =>
  w.entities.filter((e) => e.solid && w.isActive(e)).map((e) => e.id);

describe('World rules', () => {
  it('all coins hides the door', () => {
    const w = world(
      [player(3), coin('c1', 3), coin('c2', 8), obj('d', 'door', 12)],
      [rule('r', { kind: 'all-coins' }, { kind: 'hide', object: 'd' })],
    );
    step(w); // first coin
    expect(solidIds(w)).toContain('d');
    moveTo(w, 8);
    step(w); // second coin: the rule hides the door at the end of this step
    expect(solidIds(w)).not.toContain('d');
  });

  it('all coins ignores hidden coins', () => {
    const w = world(
      [player(3), coin('c1', 3), coin('c2', 8, true), obj('deco', 'deco', 12)],
      [
        rule('a', { kind: 'all-coins' }, { kind: 'add-points', amount: 5 }),
        rule('b', { kind: 'touch', object: 'deco' }, { kind: 'show', object: 'c2' }),
      ],
    );
    expect(count(step(w), 'points')).toBe(1);
    moveTo(w, 12);
    step(w);
    expect(w.entities.find((e) => e.id === 'c2')?.hidden).toBe(false);
    moveTo(w, 8);
    const ev = step(w);
    expect(kinds(ev)).toContain('coin');
    expect(count(ev, 'points')).toBe(0);
  });

  it('level without visible coins never fires all-coins', () => {
    const w = world(
      [player(3), coin('c1', 20, true)],
      [rule('a', { kind: 'all-coins' }, { kind: 'add-points', amount: 5 })],
    );
    expect(count(stepUntil(w, () => false, 10).flat(), 'points')).toBe(0);
  });

  it('touch fires for a coin collected in the same step', () => {
    const w = world(
      [player(3), coin('c1', 3)],
      [rule('t', { kind: 'touch', object: 'c1' }, { kind: 'add-points', amount: 5 })],
    );
    const ev = step(w);
    expect(kinds(ev)).toContain('coin');
    expect(ev).toContainEqual({ kind: 'points', amount: 5 });
  });

  it('touch fires for deco', () => {
    const w = world(
      [player(3), obj('deco', 'deco', 3)],
      [rule('t', { kind: 'touch', object: 'deco' }, { kind: 'show-text', text: 'Hi' })],
    );
    expect(step(w)).toContainEqual({ kind: 'text', text: 'Hi' });
  });

  it('touch on goal fires before the level ends', () => {
    const w = world(
      [player(3), obj('g', 'goal', 3)],
      [rule('t', { kind: 'touch', object: 'g' }, { kind: 'add-points', amount: 5 })],
    );
    const ev = step(w);
    expect(kinds(ev)).toContain('level-complete');
    expect(ev).toContainEqual({ kind: 'points', amount: 5 });
  });

  it('level start runs in start, not in step', () => {
    const w = world(
      [player(3)],
      [rule('s', { kind: 'level-start' }, { kind: 'show-text', text: 'Hallo' })],
    );
    expect(w.start()).toEqual([{ kind: 'text', text: 'Hallo' }]);
    expect(kinds(stepUntil(w, () => false, 5).flat())).not.toContain('text');
    const fresh = world(
      [player(3)],
      [rule('s', { kind: 'level-start' }, { kind: 'show-text', text: 'Hallo' })],
    );
    expect(kinds(step(fresh))).not.toContain('text');
  });

  it('each rule fires once per world', () => {
    const w = world(
      [player(3), obj('deco', 'deco', 3)],
      [rule('t', { kind: 'touch', object: 'deco' }, { kind: 'add-life' })],
    );
    expect(count(stepUntil(w, () => false, 5).flat(), 'life')).toBe(1);
  });

  it('rules run in list order and stop after complete-level', () => {
    const w = world(
      [player(3), obj('deco', 'deco', 3)],
      [
        rule('a', { kind: 'touch', object: 'deco' }, { kind: 'complete-level' }),
        rule('b', { kind: 'touch', object: 'deco' }, { kind: 'add-points', amount: 5 }),
      ],
    );
    const ev = step(w);
    expect(kinds(ev)).toContain('level-complete');
    expect(ev).toContainEqual({ kind: 'sound', name: 'goal' });
    expect(kinds(ev)).not.toContain('points');
  });

  it('complete-level after the goal does not complete twice', () => {
    const w = world(
      [player(3), obj('g', 'goal', 3)],
      [rule('a', { kind: 'touch', object: 'g' }, { kind: 'complete-level' })],
    );
    const ev = step(w);
    expect(count(ev, 'level-complete')).toBe(1);
    expect(ev.filter((e) => e.kind === 'sound' && e.name === 'goal')).toHaveLength(1);
  });

  it('no rules after death', () => {
    const w = world(
      [player(3), obj('deco', 'deco', 3), obj('s', 'spikes', 3)],
      [rule('t', { kind: 'touch', object: 'deco' }, { kind: 'add-points', amount: 5 })],
    );
    const ev = step(w);
    expect(kinds(ev)).toContain('life-lost');
    expect(kinds(ev)).not.toContain('points');
  });

  it('hide and show skip removed entities and the player', () => {
    const w = world(
      [player(3), coin('c1', 3), obj('deco', 'deco', 3)],
      [
        rule('a', { kind: 'touch', object: 'deco' }, { kind: 'hide', object: 'c1' }),
        rule('b', { kind: 'touch', object: 'deco' }, { kind: 'hide', object: 'p' }),
      ],
    );
    expect(() => step(w)).not.toThrow();
    expect(w.player?.hidden).toBe(false);
  });

  it('skips incomplete rules', () => {
    const w = world(
      [player(3), obj('deco', 'deco', 3)],
      [
        rule('a', { kind: 'touch', object: null }, { kind: 'add-life' }),
        rule('b', { kind: 'touch', object: 'obj-99' }, { kind: 'add-life' }),
        rule('c', { kind: 'touch', object: 'deco' }, { kind: 'hide', object: null }),
        rule('d', { kind: 'touch', object: 'deco' }, { kind: 'hide', object: 'obj-99' }),
        rule('e', { kind: 'level-start' }, { kind: 'show', object: null }),
        rule('f', { kind: 'touch', object: 'far' }, { kind: 'add-life' }),
        rule('g', { kind: 'touch', object: 'deco' }, { kind: 'hide', object: 'far' }),
      ],
      [obj('far', 'deco', 20)],
    );
    expect(w.start()).toEqual([]);
    expect(stepUntil(w, () => false, 5).flat()).toEqual([]);
  });
});
