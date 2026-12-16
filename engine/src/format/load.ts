import { TILE_SIZE } from '../assets/manifest';
import { BLOCK_SPECS } from '../blocks/specs';
import type { PropSpec } from '../blocks/specs';
import type { TextKey } from '../i18n/de';
import { t } from '../i18n/de';
import { FORMAT_VERSION } from './types';
import type {
  Animation,
  AssetRef,
  BlockType,
  KeyBindings,
  Level,
  Level3,
  PlacedObject,
  ProjectFile,
  PropValue,
  Rule,
  Settings,
  SoundName,
  Then,
  When,
} from './types';

/** Single source: the tile size of the bundled Kenney sheet. */
export const DEFAULT_TILE_SIZE = TILE_SIZE;

export const DEFAULT_WIDTH = 480;
export const DEFAULT_HEIGHT = 270;

export class ProjectError extends Error {
  constructor(readonly key: TextKey) {
    super(t(key));
    this.name = 'ProjectError';
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Migrations = Record<number, (p: any) => any>;
export const MIGRATIONS: Migrations = {
  // v1 → v2: levels get rules (hidden is filled in by the prop defaults)
  1: (p: Obj): Obj => ({
    ...p,
    formatVersion: 2,
    levels: Array.isArray(p.levels)
      ? p.levels.map((l: unknown) => (isObj(l) ? { ...l, rules: [] } : l))
      : p.levels,
  }),
};

const DEFAULT_KEYS: KeyBindings = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
};

const invalid = (): never => {
  throw new ProjectError('project.invalid');
};

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function str(v: unknown): string {
  return typeof v === 'string' ? v : invalid();
}
function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : invalid();
}
function posInt(v: unknown): number {
  const n = num(v);
  return Number.isInteger(n) && n > 0 ? n : invalid();
}
function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : invalid();
}
/** Rejects a list that holds the same id twice. */
function unique(ids: string[]): void {
  if (new Set(ids).size !== ids.length) invalid();
}
function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
function level3(v: unknown, fallback: Level3): Level3 {
  return typeof v === 'number' && Number.isFinite(v)
    ? (clamp(Math.round(v), 1, 3) as Level3)
    : fallback;
}

function migrate(raw: unknown, migrations: Migrations): unknown {
  if (!isObj(raw)) return invalid();
  const version = raw.formatVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) return invalid();
  if (version > FORMAT_VERSION) throw new ProjectError('project.tooNew');
  let current: unknown = raw;
  for (let v = version; v < FORMAT_VERSION; v++) {
    const step = migrations[v];
    if (!step) return invalid();
    current = step(current);
  }
  return current;
}

function loadKeys(v: unknown): KeyBindings {
  if (v === undefined) return structuredClone(DEFAULT_KEYS);
  if (!isObj(v)) return invalid();
  const list = (x: unknown): string[] => arr(x).map(str);
  return { left: list(v.left), right: list(v.right), jump: list(v.jump) };
}

function loadSettings(v: unknown): Settings {
  if (!isObj(v)) return invalid();
  return {
    // Stage 1: resolution and tile size are fixed; whatever the file says is overwritten.
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    tileSize: DEFAULT_TILE_SIZE,
    gravity: level3(v.gravity, 2),
    keys: loadKeys(v.keys),
  };
}

function loadAnimation(v: unknown): Animation {
  if (!isObj(v)) return invalid();
  const fps = num(v.fps);
  if (fps <= 0) invalid();
  return {
    frames: arr(v.frames).map((f) => {
      const n = num(f);
      return Number.isInteger(n) && n >= 0 ? n : invalid();
    }),
    fps,
  };
}

function loadAsset(v: unknown): AssetRef {
  if (!isObj(v)) return invalid();
  const id = str(v.id);
  if (v.kind === 'builtin') return { id, kind: 'builtin', builtinId: str(v.builtinId) };
  if (v.kind === 'image') {
    if (!isObj(v.animations)) return invalid();
    const animations: Record<string, Animation> = {};
    for (const [name, anim] of Object.entries(v.animations)) animations[name] = loadAnimation(anim);
    const asset: AssetRef = {
      id,
      kind: 'image',
      name: str(v.name),
      // Only inline pictures: a web address would make every player's browser call that server.
      dataUrl: /^data:image\//.test(str(v.dataUrl)) ? str(v.dataUrl) : invalid(),
      frameWidth: posInt(v.frameWidth),
      frameHeight: posInt(v.frameHeight),
      animations,
    };
    if (v.facesLeft === true) asset.facesLeft = true;
    return asset;
  }
  return invalid();
}

function loadProp(spec: PropSpec, v: unknown): PropValue {
  const d = spec.default;
  switch (spec.kind) {
    case 'level3':
      return level3(v, d as Level3);
    case 'int':
      return typeof v === 'number' && Number.isFinite(v)
        ? clamp(Math.round(v), spec.min ?? -Infinity, spec.max ?? Infinity)
        : d;
    case 'bool':
      return typeof v === 'boolean' ? v : d;
    case 'choice':
      return typeof v === 'string' && spec.options?.some((o) => o.value === v) ? v : d;
  }
}

/** Clamp one prop value of a block type to its spec; unknown keys are an error. */
export function clampProp(type: BlockType, key: string, value: unknown): PropValue {
  const spec = BLOCK_SPECS[type].props.find((p) => p.key === key);
  return spec ? loadProp(spec, value) : invalid();
}

function loadObject(v: unknown, assetIds: Set<string>): PlacedObject {
  if (!isObj(v)) return invalid();
  const type = str(v.type);
  if (type === 'ground' || !Object.hasOwn(BLOCK_SPECS, type)) return invalid();
  const spec = BLOCK_SPECS[type as BlockType];
  const given = isObj(v.props) ? v.props : v.props === undefined ? {} : invalid();
  const props: Record<string, PropValue> = {};
  for (const p of spec.props) props[p.key] = loadProp(p, given[p.key]);
  const obj: PlacedObject = {
    id: str(v.id),
    type: type as PlacedObject['type'],
    x: num(v.x),
    y: num(v.y),
    props,
  };
  if (v.asset !== undefined) {
    const asset = str(v.asset);
    if (!assetIds.has(asset)) invalid();
    obj.asset = asset;
  }
  return obj;
}

function assetOrNull(v: unknown, assetIds: Set<string>): string | null {
  if (v === null) return null;
  const id = str(v);
  return assetIds.has(id) ? id : invalid();
}

const SOUNDS: readonly SoundName[] = ['jump', 'coin', 'hit', 'stomp', 'goal'];
export const MAX_RULE_TEXT = 60;

function objectRef(v: unknown): string | null {
  return v === null ? null : str(v);
}

function loadWhen(v: unknown): When {
  if (!isObj(v)) return invalid();
  switch (v.kind) {
    case 'all-coins':
    case 'level-start':
      return { kind: v.kind };
    case 'touch':
      return { kind: 'touch', object: objectRef(v.object) };
  }
  return invalid();
}

function loadThen(v: unknown, objects: PlacedObject[]): Then {
  if (!isObj(v)) return invalid();
  switch (v.kind) {
    case 'hide':
    case 'show': {
      const object = objectRef(v.object);
      if (objects.some((o) => o.id === object && o.type === 'player')) invalid();
      return { kind: v.kind, object };
    }
    case 'add-points':
      return { kind: 'add-points', amount: clamp(Math.round(num(v.amount)), 1, 100) };
    case 'add-life':
    case 'complete-level':
      return { kind: v.kind };
    case 'show-text':
      return { kind: 'show-text', text: str(v.text).slice(0, MAX_RULE_TEXT) };
    case 'play-sound': {
      const sound = str(v.sound);
      return SOUNDS.includes(sound as SoundName)
        ? { kind: 'play-sound', sound: sound as SoundName }
        : invalid();
    }
  }
  return invalid();
}

/** Validate one rule; an object id missing from `objects` is allowed (incomplete rule), a player target is not. */
export function clampRule(raw: unknown, objects: PlacedObject[]): Rule {
  if (!isObj(raw)) return invalid();
  return { id: str(raw.id), when: loadWhen(raw.when), then: loadThen(raw.then, objects) };
}

function loadLevel(v: unknown, assetIds: Set<string>): Level {
  if (!isObj(v)) return invalid();
  const widthTiles = posInt(v.widthTiles);
  const heightTiles = posInt(v.heightTiles);
  const tiles = arr(v.tiles).map((tile) => assetOrNull(tile, assetIds));
  if (tiles.length !== widthTiles * heightTiles) invalid();
  const objects = arr(v.objects).map((o) => loadObject(o, assetIds));
  return {
    id: str(v.id),
    name: str(v.name),
    widthTiles,
    heightTiles,
    tiles,
    objects,
    background: assetOrNull(v.background, assetIds),
    music: v.music === null ? null : str(v.music),
    rules: v.rules === undefined ? [] : arr(v.rules).map((r) => clampRule(r, objects)),
  };
}

/** One builtin AssetRef per distinct block default asset, so default-looking blocks always resolve. */
function defaultAssets(): AssetRef[] {
  const ids = new Set(Object.values(BLOCK_SPECS).map((spec) => spec.defaultAsset));
  return [...ids].map((id) => ({ id, kind: 'builtin', builtinId: id }));
}

export function loadProject(raw: unknown, migrations: Migrations = MIGRATIONS): ProjectFile {
  const p = migrate(raw, migrations);
  if (!isObj(p) || !isObj(p.meta)) return invalid();
  const assets = arr(p.assets).map(loadAsset);
  unique(assets.map((a) => a.id));
  const assetIds = new Set(assets.map((a) => a.id));
  const levels = arr(p.levels).map((l) => loadLevel(l, assetIds));
  // Ids are unique in the whole project: the editor selects, moves and deletes by id, rules point at it.
  unique(levels.map((l) => l.id));
  unique(levels.flatMap((l) => l.objects.map((o) => o.id)));
  for (const ref of defaultAssets()) if (!assetIds.has(ref.id)) assets.push(ref);
  if (levels.length === 0) invalid();
  return {
    formatVersion: FORMAT_VERSION,
    meta: { title: str(p.meta.title) },
    settings: loadSettings(p.settings),
    assets,
    levels,
  };
}

export function createEmptyProject(title: string): ProjectFile {
  const widthTiles = 40;
  const heightTiles = 15;
  return {
    formatVersion: FORMAT_VERSION,
    meta: { title },
    settings: {
      width: DEFAULT_WIDTH,
      height: DEFAULT_HEIGHT,
      tileSize: DEFAULT_TILE_SIZE,
      gravity: 2,
      keys: structuredClone(DEFAULT_KEYS),
    },
    assets: defaultAssets(),
    levels: [
      {
        id: 'level-1',
        name: t('level.first'),
        widthTiles,
        heightTiles,
        tiles: new Array<string | null>(widthTiles * heightTiles).fill(null),
        objects: [],
        background: null,
        music: null,
        rules: [],
      },
    ],
  };
}
