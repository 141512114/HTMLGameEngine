import { describe, expect, it } from 'vitest';
import { FORMAT_VERSION, type PlacedObject } from '../../src/format/types';
import {
  DEFAULT_TILE_SIZE,
  ProjectError,
  createEmptyProject,
  loadProject,
  clampProp,
  clampRule,
  MIGRATIONS,
} from '../../src/format/load';
import { BLOCK_SPECS } from '../../src/blocks/specs';
import { createDemoProject } from '../../examples/demo';

function demo(): any {
  return JSON.parse(JSON.stringify(createDemoProject()));
}

function errorKey(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ProjectError);
    return (e as ProjectError).key;
  }
  return undefined;
}

describe('loadProject', () => {
  it('accepts the demo project', () => {
    expect(loadProject(demo())).toEqual(createDemoProject());
  });

  it('rejects a project without levels', () => {
    const raw = demo();
    raw.levels = [];
    expect(errorKey(() => loadProject(raw))).toBe('project.invalid');
  });

  it('adds builtin AssetRefs for block defaults missing from the assets', () => {
    const raw = demo();
    raw.assets = [];
    raw.levels[0].tiles = raw.levels[0].tiles.map(() => null);
    raw.levels[0].background = null;
    raw.levels[1].tiles = raw.levels[1].tiles.map(() => null);
    raw.levels[1].background = null;
    raw.levels = raw.levels.slice(0, 1);
    raw.levels[0].objects = [{ id: 'p1', type: 'player', x: 0, y: 0, props: {} }];
    const id = BLOCK_SPECS.player.defaultAsset;
    const assets = loadProject(raw).assets;
    expect(assets.filter((a) => a.id === id)).toEqual([{ id, kind: 'builtin', builtinId: id }]);
  });

  it('never overwrites or duplicates an existing asset id', () => {
    const raw = demo();
    const ids = loadProject(raw).assets.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('fills missing props with defaults', () => {
    const raw = demo();
    raw.levels[0].objects = [{ id: 'e1', type: 'enemy', x: 1, y: 1, props: {} }];
    expect(loadProject(raw).levels[0]!.objects[0]!.props).toEqual({
      speed: 2,
      turnAtEdges: true,
      hidden: false,
    });
  });

  it('drops unknown props and unknown extra fields', () => {
    const raw = demo();
    raw.extra = 1;
    raw.levels[0].objects = [
      { id: 'c1', type: 'coin', x: 1, y: 1, props: { points: 5, bogus: 1 }, junk: true },
    ];
    const p = loadProject(raw) as any;
    expect(p.extra).toBeUndefined();
    expect(p.levels[0].objects[0].props).toEqual({ points: 5, hidden: false });
    expect(p.levels[0].objects[0].junk).toBeUndefined();
  });

  it('rejects newer format', () => {
    const raw = demo();
    raw.formatVersion = FORMAT_VERSION + 1;
    expect(errorKey(() => loadProject(raw))).toBe('project.tooNew');
  });

  it('rejects garbage', () => {
    const badLevel = demo();
    badLevel.levels[0].tiles.pop();
    const badType = demo();
    badType.levels[0].objects.push({ id: 'x', type: 'dragon', x: 0, y: 0, props: {} });
    const groundObject = demo();
    groundObject.levels[0].objects.push({ id: 'x', type: 'ground', x: 0, y: 0, props: {} });
    const badTile = demo();
    badTile.levels[0].tiles[0] = 'nope';
    const badAsset = demo();
    badAsset.levels[0].objects.push({
      id: 'x',
      type: 'coin',
      x: 0,
      y: 0,
      props: {},
      asset: 'nope',
    });
    const badBackground = demo();
    badBackground.levels[0].background = 'nope';
    const noVersion = demo();
    delete noVersion.formatVersion;
    for (const raw of [
      null,
      'x',
      {},
      [],
      badLevel,
      badType,
      groundObject,
      badTile,
      badAsset,
      badBackground,
      noVersion,
    ]) {
      expect(errorKey(() => loadProject(raw))).toBe('project.invalid');
    }
  });

  it('clamps out-of-range props', () => {
    const raw = demo();
    raw.levels[0].objects = [
      { id: 'p', type: 'player', x: 1, y: 1, props: { lives: 99 } },
      { id: 'e', type: 'enemy', x: 5, y: 1, props: { speed: 7 } },
    ];
    const objs = loadProject(raw).levels[0]!.objects;
    expect(objs[0]!.props.lives).toBe(9);
    expect(objs[1]!.props.speed).toBe(3);
  });
});

describe('migrations', () => {
  it('applies migration v0 → v1', () => {
    const raw = demo();
    raw.formatVersion = 0;
    const migrated = loadProject(raw, {
      ...MIGRATIONS,
      0: (p) => ({ ...p, meta: { ...p.meta, title: 'migrated' } }),
    });
    expect(migrated.meta.title).toBe('migrated');
    expect(migrated.formatVersion).toBe(FORMAT_VERSION);
  });
  it('rejects a version without migration path', () => {
    const raw = demo();
    raw.formatVersion = 0;
    expect(errorKey(() => loadProject(raw))).toBe('project.invalid');
  });
});

describe('loadProject fixed stage-1 settings', () => {
  it('overrides tileSize, width and height regardless of the file', () => {
    const raw = demo();
    raw.settings.tileSize = 32;
    raw.settings.width = 800;
    raw.settings.height = 600;
    const p = loadProject(raw);
    expect(p.settings.tileSize).toBe(DEFAULT_TILE_SIZE);
    expect(p.settings.width).toBe(480);
    expect(p.settings.height).toBe(270);
  });
});

describe('createEmptyProject', () => {
  it('creates a valid empty project', () => {
    const p = createEmptyProject('Test');
    expect(p.formatVersion).toBe(FORMAT_VERSION);
    expect(p.meta.title).toBe('Test');
    expect(p.settings.width).toBe(480);
    expect(p.settings.height).toBe(270);
    expect(p.levels).toHaveLength(1);
    expect(p.levels[0]!.tiles.length).toBe(600);
    expect(loadProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
});

describe('image facing and clampProp', () => {
  it('rejects duplicate object ids, also across levels', () => {
    const raw = demo();
    const first = raw.levels[0].objects[0];
    raw.levels[0].objects.push({ ...first });
    expect(errorKey(() => loadProject(raw))).toBe('project.invalid');
    const across = demo();
    across.levels[1].objects.push({ ...across.levels[0].objects[0] });
    expect(errorKey(() => loadProject(across))).toBe('project.invalid');
  });

  it('rejects duplicate level ids', () => {
    const raw = demo();
    raw.levels[1].id = raw.levels[0].id;
    expect(errorKey(() => loadProject(raw))).toBe('project.invalid');
  });

  it('accepts only data:image URLs for uploaded images', () => {
    const img = (dataUrl: string) => {
      const raw = demo();
      raw.assets.push({
        id: 'u',
        kind: 'image',
        name: 'u',
        dataUrl,
        frameWidth: 16,
        frameHeight: 16,
        animations: {},
      });
      return raw;
    };
    expect(() => loadProject(img('data:image/png;base64,AA=='))).not.toThrow();
    for (const url of ['https://example.com/pixel.png', 'data:text/html,<b>x</b>', 'pixel.png']) {
      expect(errorKey(() => loadProject(img(url)))).toBe('project.invalid');
    }
  });

  it('keeps facesLeft on uploaded images and defaults to absent', () => {
    const raw = demo();
    const img = (id: string, extra: object) => ({
      id,
      kind: 'image',
      name: id,
      dataUrl: 'data:image/png;base64,AA==',
      frameWidth: 16,
      frameHeight: 16,
      animations: {},
      ...extra,
    });
    raw.assets.push(img('u1', { facesLeft: true }), img('u2', {}));
    const assets = loadProject(raw).assets;
    expect(assets.find((a) => a.id === 'u1')).toMatchObject({ facesLeft: true });
    expect(assets.find((a) => a.id === 'u2')).not.toHaveProperty('facesLeft', true);
  });

  it('clamps a single prop like the loader', () => {
    expect(clampProp('player', 'lives', 99)).toBe(9);
    expect(clampProp('player', 'lives', 'x')).toBe(3);
  });
});

describe('format version 2: rules', () => {
  const coinObj = { id: 'c1', type: 'coin', x: 0, y: 0, props: {} } as PlacedObject;

  it('migrates a version-1 file', () => {
    const raw = demo();
    raw.formatVersion = 1;
    for (const l of raw.levels) {
      delete l.rules;
      for (const o of l.objects) delete o.props.hidden;
    }
    const p = loadProject(raw);
    expect(p.formatVersion).toBe(2);
    expect(p.levels[0]!.rules).toEqual([]);
    const coins = p.levels[0]!.objects.filter((o) => o.type === 'coin');
    expect(coins.length).toBeGreaterThan(0);
    expect(coins.every((o) => o.props.hidden === false)).toBe(true);
  });

  it('version-2 file without rules loads with empty rules', () => {
    const raw = demo();
    delete raw.levels[0].rules;
    expect(loadProject(raw).levels[0]!.rules).toEqual([]);
  });

  it('rejects a file from version 3', () => {
    const raw = demo();
    raw.formatVersion = 3;
    expect(errorKey(() => loadProject(raw))).toBe('project.tooNew');
  });

  it('clamps rule values', () => {
    const rule = (then: unknown) => ({ id: 'r', when: { kind: 'level-start' }, then });
    const pts = (amount: number) =>
      (clampRule(rule({ kind: 'add-points', amount }), []).then as any).amount;
    expect(pts(0)).toBe(1);
    expect(pts(250)).toBe(100);
    expect(pts(7.6)).toBe(8);
    const text = (s: string) =>
      (clampRule(rule({ kind: 'show-text', text: s }), []).then as any).text;
    expect(text('x'.repeat(61))).toBe('x'.repeat(60));
    expect(text('x'.repeat(60))).toBe('x'.repeat(60));
    expect(text('Geheimgang! Äöüß')).toBe('Geheimgang! Äöüß');
  });

  it('rejects bad rules', () => {
    const ok = { id: 'r', when: { kind: 'level-start' }, then: { kind: 'add-life' } };
    const player = { id: 'p1', type: 'player', x: 0, y: 0, props: {} } as PlacedObject;
    const bad: unknown[] = [
      { ...ok, when: { kind: 'score' } },
      { ...ok, then: { kind: 'explode' } },
      { ...ok, then: { kind: 'play-sound', sound: 'boom' } },
      { ...ok, then: { kind: 'hide', object: 'p1' } },
      { ...ok, then: { kind: 'show', object: 'p1' } },
      { when: ok.when, then: ok.then },
      { ...ok, when: { kind: 'touch', object: 5 } },
    ];
    for (const r of bad)
      expect(() => clampRule(r, [player]), JSON.stringify(r)).toThrow(ProjectError);
  });

  it('keeps a rule whose object is missing', () => {
    const rule = {
      id: 'r',
      when: { kind: 'touch', object: 'obj-99' },
      then: { kind: 'hide', object: null },
    };
    expect(clampRule(rule, [coinObj])).toEqual(rule);
  });
});
