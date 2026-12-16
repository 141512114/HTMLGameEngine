import {
  BLOCK_SPECS,
  BUILTIN_ASSETS,
  clampProp,
  createEmptyProject,
  t,
  type AssetRef,
  type BlockType,
  type Level,
  type PlacedObject,
  type ProjectFile,
  type PropValue,
} from '@hge/engine';
import { clampToLevel, snapToTile, widthInTiles } from './geometry';

const BACKGROUND = 'bg-sky';

function nextNumber(ids: string[], prefix: string): number {
  let max = 0;
  for (const id of ids) {
    const m = new RegExp(`^${prefix}-(\\d+)$`).exec(id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

export function uniqueId(prefix: string, existing: string[]): string {
  const taken = new Set(existing);
  let n = nextNumber(existing, prefix);
  while (taken.has(`${prefix}-${n}`)) n++;
  return `${prefix}-${n}`;
}

/** Id under which a project is stored in the browser: `proj-<time>-<chance>`. */
export function newProjectId(now = Date.now(), random = Math.random()): string {
  return `proj-${now}-${random.toString(36).slice(2, 8) || '0'}`;
}

export function levelAt(p: ProjectFile, index: number): Level {
  const level = p.levels[index];
  if (!level) throw new Error(`No level at index ${index}`);
  return level;
}

export function withLevel(p: ProjectFile, index: number, change: (l: Level) => Level): ProjectFile {
  const levels = p.levels.map((l, i) => (i === index ? change(l) : l));
  return { ...p, levels };
}

/** Adds a builtin asset reference when the project does not have it yet. */
function withBuiltin(p: ProjectFile, id: string): ProjectFile {
  if (p.assets.some((a) => a.id === id)) return p;
  if (!Object.hasOwn(BUILTIN_ASSETS, id)) throw new Error(`Unknown asset: ${id}`);
  return { ...p, assets: [...p.assets, { id, kind: 'builtin', builtinId: id }] };
}

function mapObject(
  p: ProjectFile,
  level: number,
  id: string,
  change: (o: PlacedObject) => PlacedObject,
): ProjectFile {
  const target = levelAt(p, level);
  const objects = target.objects.map((o) => (o.id === id ? change(o) : o));
  if (objects.every((o, i) => o === target.objects[i])) return p;
  return withLevel(p, level, (l) => ({ ...l, objects }));
}

function ruleObjectIds(level: Level): string[] {
  return level.rules.flatMap((r) =>
    [r.when, r.then].flatMap((x) => ('object' in x && x.object !== null ? [x.object] : [])),
  );
}

export function placeObject(
  p: ProjectFile,
  level: number,
  type: Exclude<BlockType, 'ground'>,
  x: number,
  y: number,
): { project: ProjectFile; id: string } {
  const target = levelAt(p, level);
  const ts = p.settings.tileSize;
  const id = uniqueId(
    'obj',
    // Ids that rules still point at stay taken, so a deleted object's id never retargets a rule.
    p.levels.flatMap((l) => [...l.objects.map((o) => o.id), ...ruleObjectIds(l)]),
  );
  const props: Record<string, PropValue> = Object.fromEntries(
    BLOCK_SPECS[type].props.map((s) => [s.key, s.default]),
  );
  const pos = cell(x, y, target, ts, widthInTiles({ type, props }));
  const obj: PlacedObject = { id, type, x: pos.x, y: pos.y, props };
  const project = withLevel(p, level, (l) => ({ ...l, objects: [...l.objects, obj] }));
  return { project, id };
}

/** Snaps a pixel position to the tile grid and keeps it inside the level. */
function cell(
  x: number,
  y: number,
  level: Level,
  ts: number,
  widthTiles = 1,
): { x: number; y: number } {
  const snapped = snapToTile(x, y, ts);
  return clampToLevel(snapped.x, snapped.y, level, ts, widthTiles);
}

export function moveObject(
  p: ProjectFile,
  level: number,
  id: string,
  x: number,
  y: number,
): ProjectFile {
  const target = levelAt(p, level);
  const ts = p.settings.tileSize;
  return mapObject(p, level, id, (o) => {
    const pos = cell(x, y, target, ts, widthInTiles(o));
    return pos.x === o.x && pos.y === o.y ? o : { ...o, x: pos.x, y: pos.y };
  });
}

export function deleteObject(p: ProjectFile, level: number, id: string): ProjectFile {
  const target = levelAt(p, level);
  if (!target.objects.some((o) => o.id === id)) return p;
  return withLevel(p, level, (l) => ({ ...l, objects: l.objects.filter((o) => o.id !== id) }));
}

export function setProp(
  p: ProjectFile,
  level: number,
  id: string,
  key: string,
  value: unknown,
): ProjectFile {
  const target = levelAt(p, level);
  const ts = p.settings.tileSize;
  return mapObject(p, level, id, (o) => {
    const clamped = clampProp(o.type, key, value);
    if (o.props[key] === clamped) return o;
    const next: PlacedObject = { ...o, props: { ...o.props, [key]: clamped } };
    // A wider platform must not stick out of the level.
    const pos = cell(o.x, o.y, target, ts, widthInTiles(next));
    return { ...next, x: pos.x, y: pos.y };
  });
}

export function setObjectAsset(
  p: ProjectFile,
  level: number,
  id: string,
  asset: string | null,
): ProjectFile {
  const target = levelAt(p, level);
  const obj = target.objects.find((o) => o.id === id);
  if (!obj || (obj.asset ?? null) === asset) return p;
  const base = asset === null ? p : withBuiltin(p, asset);
  return mapObject(base, level, id, (o) => {
    const next: PlacedObject = { ...o };
    if (asset === null) delete next.asset;
    else next.asset = asset;
    return next;
  });
}

export function paint(
  p: ProjectFile,
  level: number,
  cells: { tx: number; ty: number }[],
  tile: string | null,
): ProjectFile {
  const target = levelAt(p, level);
  const tiles = [...target.tiles];
  let changed = false;
  for (const { tx, ty } of cells) {
    if (tx < 0 || ty < 0 || tx >= target.widthTiles || ty >= target.heightTiles) continue;
    const i = ty * target.widthTiles + tx;
    if (tiles[i] === tile) continue;
    tiles[i] = tile;
    changed = true;
  }
  if (!changed) return p;
  const base = tile === null ? p : withBuiltin(p, tile);
  return withLevel(base, level, (l) => ({ ...l, tiles }));
}

export function addLevel(p: ProjectFile): ProjectFile {
  const base = withBuiltin(p, BACKGROUND);
  const blank = levelAt(createEmptyProject(''), 0);
  const level: Level = {
    ...blank,
    id: uniqueId(
      'level',
      p.levels.map((l) => l.id),
    ),
    name: t('editor.levelName', { n: p.levels.length + 1 }),
    background: BACKGROUND,
  };
  return { ...base, levels: [...base.levels, level] };
}

/** Sets the game title; an empty or unchanged title keeps the project as it is. */
export function setTitle(p: ProjectFile, title: string): ProjectFile {
  const trimmed = title.trim();
  if (trimmed === '' || trimmed === p.meta.title) return p;
  return { ...p, meta: { ...p.meta, title: trimmed } };
}

export function renameLevel(p: ProjectFile, level: number, name: string): ProjectFile {
  const trimmed = name.trim();
  if (trimmed === '' || trimmed === levelAt(p, level).name) return p;
  return withLevel(p, level, (l) => ({ ...l, name: trimmed }));
}

export function moveLevel(p: ProjectFile, from: number, to: number): ProjectFile {
  levelAt(p, from);
  levelAt(p, to);
  const levels = [...p.levels];
  const [moved] = levels.splice(from, 1);
  levels.splice(to, 0, moved as Level);
  return { ...p, levels };
}

export function canDeleteLevel(p: ProjectFile): boolean {
  return p.levels.length > 1;
}

export function deleteLevel(p: ProjectFile, level: number): ProjectFile {
  if (!canDeleteLevel(p)) throw new Error('The last level cannot be deleted');
  levelAt(p, level);
  return { ...p, levels: p.levels.filter((_, i) => i !== level) };
}

export function addImage(p: ProjectFile, asset: AssetRef): ProjectFile {
  if (p.assets.some((a) => a.id === asset.id)) throw new Error(`Asset already exists: ${asset.id}`);
  return { ...p, assets: [...p.assets, asset] };
}
