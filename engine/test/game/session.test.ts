import { describe, expect, it } from 'vitest';
import { GameSession } from '../../src/game/session';
import { createEmptyProject } from '../../src/format/load';
import { emptyInput, type Action, type InputState } from '../../src/core/input';
import type { Level, PlacedObject, ProjectFile, Rule } from '../../src/format/types';

const W = 30;
const H = 15;
const FLOOR_ROW = 10;

function level(
  id: string,
  objects: (ts: number) => PlacedObject[],
  floor = true,
): (ts: number) => Level {
  return (ts) => {
    const tiles: (string | null)[] = new Array<string | null>(W * H).fill(null);
    if (floor) for (let x = 0; x < W; x++) tiles[FLOOR_ROW * W + x] = 'g';
    return {
      id,
      name: id,
      widthTiles: W,
      heightTiles: H,
      tiles,
      objects: objects(ts),
      background: null,
      music: null,
      rules: [],
    };
  };
}

function player(ts: number, id = 'p', x = 3, lives = 3): PlacedObject {
  return {
    id,
    type: 'player',
    x: x * ts,
    y: (FLOOR_ROW - 1) * ts,
    props: { speed: 2, jumpHeight: 2, lives },
  };
}
function coin(ts: number, x: number): PlacedObject {
  return { id: `c${x}`, type: 'coin', x: x * ts, y: (FLOOR_ROW - 1) * ts, props: { points: 10 } };
}
function goal(ts: number, x: number): PlacedObject {
  return { id: `g${x}`, type: 'goal', x: x * ts, y: (FLOOR_ROW - 1) * ts, props: {} };
}

function withRules(l: (ts: number) => Level, rules: Rule[]): (ts: number) => Level {
  return (ts) => ({ ...l(ts), rules });
}
const rule = (id: string, when: Rule['when'], then: Rule['then']): Rule => ({ id, when, then });
const onStart = { kind: 'level-start' } as const;

function project(...levels: ((ts: number) => Level)[]): ProjectFile {
  const p = createEmptyProject('t');
  p.levels = levels.map((l) => l(p.settings.tileSize));
  return p;
}

const idle = emptyInput();
function inp(held: Action[] = [], pressed: Action[] = []): InputState {
  return { held: new Set(held), pressed: new Set(pressed) };
}
function run(s: GameSession, n: number, input: InputState = idle): void {
  for (let i = 0; i < n; i++) s.step(input);
}

/** Steps until a life is lost (the level has no floor, so the player falls). */
function runUntilDeath(s: GameSession): void {
  const lives = s.lives;
  for (let i = 0; i < 600 && s.lives === lives; i++) s.step(idle);
}

describe('GameSession', () => {
  it('starts playing with lives from the first player', () => {
    const s = new GameSession(project(level('a', (ts) => [player(ts, 'p', 3, 5)])));
    expect(s.screen).toBe('playing');
    expect(s.lives).toBe(5);
    expect(s.score).toBe(0);
    expect(s.levelIndex).toBe(0);
  });

  it('takes lives from the first player of the start level, also after a restart', () => {
    const s = new GameSession(
      project(
        level('a', (ts) => [player(ts, 'p', 3, 3)]),
        level('b', (ts) => [player(ts, 'p', 3, 1)], false),
      ),
      1,
    );
    expect(s.lives).toBe(1);
    runUntilDeath(s);
    expect(s.screen).toBe('game-over');
    s.step(inp([], ['jump']));
    expect(s.levelIndex).toBe(1);
    expect(s.lives).toBe(1);
  });

  it('collecting a coin raises the score and returns the sound', () => {
    const s = new GameSession(project(level('a', (ts) => [player(ts), coin(ts, 3)])));
    const sounds = s.step(idle);
    expect(s.score).toBe(10);
    expect(sounds).toContain('coin');
  });

  it('losing a life reloads the level and resets the score to level start', () => {
    // coin overlaps the player; no floor under the player -> falls out of the level
    const s = new GameSession(project(level('a', (ts) => [player(ts), coin(ts, 3)], false)));
    runUntilDeath(s);
    expect(s.lives).toBe(2);
    expect(s.score).toBe(0);
    expect(s.screen).toBe('playing');
    expect(s.world.player).not.toBeNull();
  });

  it('keeps carried-over score after a death in a later level', () => {
    const s = new GameSession(
      project(
        level('a', (ts) => [player(ts), goal(ts, 3), coin(ts, 3)]),
        level('b', (ts) => [player(ts), coin(ts, 3)], false),
      ),
    );
    s.step(idle);
    expect(s.levelIndex).toBe(1);
    expect(s.score).toBe(10);
    runUntilDeath(s);
    expect(s.lives).toBe(2);
    expect(s.score).toBe(10);
  });

  it('last life lost -> game-over; jump restarts at level 0 with full lives', () => {
    const s = new GameSession(project(level('a', (ts) => [player(ts, 'p', 3, 1)], false)));
    runUntilDeath(s);
    expect(s.screen).toBe('game-over');
    expect(s.lives).toBe(0);
    const before = s.world;
    run(s, 5);
    expect(s.world).toBe(before); // world is not stepped
    expect(s.screen).toBe('game-over');
    s.step(inp([], ['jump']));
    expect(s.screen).toBe('playing');
    expect(s.levelIndex).toBe(0);
    expect(s.lives).toBe(1);
    expect(s.score).toBe(0);
  });

  it('goal in level 1 of 2 -> levelIndex 1, goal in level 2 -> won', () => {
    const s = new GameSession(
      project(
        level('a', (ts) => [player(ts), goal(ts, 3)]),
        level('b', (ts) => [player(ts), goal(ts, 3)]),
      ),
    );
    const sounds = s.step(idle);
    expect(sounds).toContain('goal');
    expect(s.levelIndex).toBe(1);
    expect(s.screen).toBe('playing');
    s.step(idle);
    expect(s.screen).toBe('won');
    expect(s.world).toBeDefined();
  });

  it('jump in won restarts from level 0', () => {
    const s = new GameSession(project(level('a', (ts) => [player(ts), goal(ts, 3)])));
    s.step(idle);
    expect(s.screen).toBe('won');
    s.step(inp([], ['jump']));
    expect(s.screen).toBe('playing');
    expect(s.levelIndex).toBe(0);
  });

  it('a level without a player -> no-player, step does not throw', () => {
    const s = new GameSession(project(level('a', () => [])));
    expect(s.screen).toBe('no-player');
    expect(() => run(s, 10, inp(['right'], ['jump']))).not.toThrow();
    expect(s.screen).toBe('no-player');
  });

  it('with two players only the first moves', () => {
    const s = new GameSession(
      project(level('a', (ts) => [player(ts, 'p1', 3), player(ts, 'p2', 10)])),
    );
    const second = s.world.entities.filter((e) => e.type === 'player');
    expect(second).toHaveLength(1);
    const x = s.world.player!.x;
    run(s, 30, inp(['right']));
    expect(s.world.player!.x).toBeGreaterThan(x);
    expect(s.world.player!.id).toBe('p1');
  });

  it('startLevel is clamped to the valid range', () => {
    const p = project(
      level('a', (ts) => [player(ts)]),
      level('b', (ts) => [player(ts)]),
    );
    expect(new GameSession(p, 1).levelIndex).toBe(1);
    expect(new GameSession(p, 99).levelIndex).toBe(1);
    expect(new GameSession(p, -3).levelIndex).toBe(0);
  });

  describe('rules', () => {
    it('rule points are lost with a life', () => {
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts)], false),
            [rule('r', onStart, { kind: 'add-points', amount: 20 })],
          ),
        ),
      );
      expect(s.score).toBe(20);
      runUntilDeath(s);
      expect(s.lives).toBe(2);
      expect(s.score).toBe(20); // reset to level start (0), rule fired again
    });

    it('level-start life gives one life per visit', () => {
      const lifeRule = rule('r', onStart, { kind: 'add-life' });
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts), goal(ts, 3)], false),
            [lifeRule],
          ),
          withRules(
            level('b', (ts) => [player(ts)], false),
            [lifeRule],
          ),
        ),
      );
      expect(s.lives).toBe(4);
      s.step(idle); // goal at player -> next level, cleared lifeRules -> +1
      expect(s.levelIndex).toBe(1);
      expect(s.lives).toBe(5);
      runUntilDeath(s);
      expect(s.lives).toBe(4); // loss -1, no new +1
    });

    it('restart forgets life rules', () => {
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts, 'p', 3, 1)], false),
            [rule('r', onStart, { kind: 'add-life' })],
          ),
        ),
      );
      expect(s.lives).toBe(2);
      runUntilDeath(s);
      runUntilDeath(s);
      expect(s.screen).toBe('game-over');
      s.step(inp([], ['jump']));
      expect(s.lives).toBe(2);
    });

    it('text shows for 3 seconds and the newer one wins', () => {
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts), coin(ts, 3)]),
            [
              rule('r1', onStart, { kind: 'show-text', text: 'alt' }),
              rule('r2', { kind: 'all-coins' }, { kind: 'show-text', text: 'neu' }),
            ],
          ),
        ),
      );
      expect(s.text).toBe('alt');
      s.step(idle); // coin collected -> r2
      expect(s.text).toBe('neu');
      run(s, 179);
      expect(s.text).toBe('neu');
      s.step(idle);
      expect(s.text).toBeNull();
    });

    it('level-start text is there before the first step', () => {
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts)]),
            [rule('r', onStart, { kind: 'show-text', text: 'Hallo' })],
          ),
        ),
      );
      expect(s.text).toBe('Hallo');
    });

    it('level-start sound is returned by the next step', () => {
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts)]),
            [rule('r', onStart, { kind: 'play-sound', sound: 'coin' })],
          ),
        ),
      );
      expect(s.step(idle)).toEqual(['coin']);
      expect(s.step(idle)).toEqual([]);
    });

    it('restart drops sounds left over from the ended run', () => {
      const s = new GameSession(
        project(
          level('a', (ts) => [player(ts), goal(ts, 3)]),
          withRules(
            level('b', (ts) => [player(ts)]),
            [rule('r', onStart, { kind: 'complete-level' })],
          ),
        ),
      );
      s.step(idle); // a -> b, b completes at start -> won
      expect(s.screen).toBe('won');
      s.step(inp([], ['jump'])); // restart
      expect(s.step(idle)).toEqual(['goal']); // only a's goal, not the old pending one
    });

    it('complete-level at start advances and ends in won', () => {
      const done = rule('r', onStart, { kind: 'complete-level' });
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts)]),
            [done],
          ),
          withRules(
            level('b', (ts) => [player(ts)]),
            [done],
          ),
        ),
      );
      expect(s.screen).toBe('won');
    });

    it('plays the sounds of a run that ended at level start', () => {
      const s = new GameSession(
        project(
          withRules(
            level('a', (ts) => [player(ts)]),
            [rule('r', onStart, { kind: 'complete-level' })],
          ),
        ),
      );
      expect(s.screen).toBe('won');
      expect(s.step(idle)).toEqual(['goal']);
      expect(s.step(idle)).toEqual([]);
    });
  });
});
