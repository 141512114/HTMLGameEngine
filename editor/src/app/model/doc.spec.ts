import {
  createDemoProject,
  createEmptyProject,
  DEFAULT_TILE_SIZE,
  loadProject,
  type AssetRef,
  type Level,
  type PlacedObject,
  type ProjectFile,
} from '@hge/engine';
import {
  addImage,
  addLevel,
  canDeleteLevel,
  deleteLevel,
  deleteObject,
  moveLevel,
  moveObject,
  newProjectId,
  paint,
  placeObject,
  renameLevel,
  setObjectAsset,
  setProp,
  setTitle,
} from './doc';
import { History } from './history';

const TS = DEFAULT_TILE_SIZE;

function deepFreeze<T>(v: T): T {
  if (typeof v === 'object' && v !== null && !Object.isFrozen(v)) {
    Object.freeze(v);
    Object.values(v).forEach(deepFreeze);
  }
  return v;
}
const frozen = (p: ProjectFile = createEmptyProject('t')) => deepFreeze(structuredClone(p));
/** Level `i` of a project, failing loudly instead of returning undefined. */
function lv(p: ProjectFile, i = 0): Level {
  const l = p.levels[i];
  if (!l) throw new Error(`no level ${i}`);
  return l;
}
/** Object `i` of level 0. */
function ob(p: ProjectFile, i = 0): PlacedObject {
  const o = lv(p).objects[i];
  if (!o) throw new Error(`no object ${i}`);
  return o;
}
const roundTrips = (p: ProjectFile) => expect(() => loadProject(structuredClone(p))).not.toThrow();

describe('doc', () => {
  it('places objects snapped and clamped, with default props', () => {
    const p = frozen();
    const { project, id } = placeObject(p, 0, 'platform', 5000, -30);
    const o = lv(project, 0).objects.find((x) => x.id === id)!;
    expect(o.x).toBe((lv(p, 0).widthTiles - 3) * TS);
    expect(o.y).toBe(0);
    expect(o.props['widthTiles']).toBe(3);
    const snapped = ob(placeObject(p, 0, 'coin', 2 * TS + 3, TS + 1).project);
    expect([snapped.x, snapped.y]).toEqual([2 * TS, TS]);
    roundTrips(project);
  });

  it('creates unique ids, also against demo ids and other levels', () => {
    const a = placeObject(frozen(), 0, 'coin', 0, 0);
    const b = placeObject(a.project, 0, 'coin', 16, 0);
    expect(a.id).not.toBe(b.id);
    const demo = frozen(createDemoProject());
    let cur = demo;
    const ids = new Set(cur.levels.flatMap((l) => l.objects.map((o) => o.id)));
    for (let i = 0; i < 3; i++) {
      const r = placeObject(cur, 1, 'coin', 0, 0);
      expect(ids.has(r.id)).toBe(false);
      ids.add(r.id);
      cur = r.project;
    }
    roundTrips(cur);
  });

  it('moves objects snapped and clamped', () => {
    const { project, id } = placeObject(frozen(), 0, 'coin', 32, 32);
    const moved = moveObject(deepFreeze(project), 0, id, -999, 99999);
    const o = ob(moved);
    expect(o.x).toBe(0);
    expect(o.y).toBe((lv(project, 0).heightTiles - 1) * TS);
    roundTrips(moved);
  });

  it('deletes objects', () => {
    const { project, id } = placeObject(frozen(), 0, 'coin', 0, 0);
    expect(lv(deleteObject(deepFreeze(project), 0, id)).objects).toEqual([]);
  });

  it('clamps props', () => {
    const { project, id } = placeObject(frozen(), 0, 'player', 0, 0);
    const next = setProp(deepFreeze(project), 0, id, 'lives', 99);
    expect(ob(next).props['lives']).toBe(9);
    roundTrips(next);
  });

  it('sets and clears an object asset', () => {
    const { project, id } = placeObject(frozen(), 0, 'deco', 0, 0);
    const withAsset = setObjectAsset(deepFreeze(project), 0, id, 'bush');
    expect(ob(withAsset).asset).toBe('bush');
    expect(withAsset.assets.some((a) => a.id === 'bush')).toBe(true);
    roundTrips(withAsset);
    const cleared = setObjectAsset(deepFreeze(withAsset), 0, id, null);
    expect('asset' in ob(cleared)).toBe(false);
  });

  it('paints, erases, ignores outside cells and adds the builtin asset', () => {
    const p = frozen();
    expect(p.assets.some((a) => a.id === 'dirt')).toBe(false);
    const w = lv(p, 0).widthTiles;
    const painted = paint(
      p,
      0,
      [
        { tx: 0, ty: 0 },
        { tx: 1, ty: 0 },
        { tx: -1, ty: 0 },
        { tx: w, ty: 0 },
      ],
      'dirt',
    );
    expect(lv(painted, 0).tiles.filter((t) => t === 'dirt')).toHaveLength(2);
    expect(painted.assets).toContainEqual({ id: 'dirt', kind: 'builtin', builtinId: 'dirt' });
    roundTrips(painted);
    const erased = paint(deepFreeze(painted), 0, [{ tx: 0, ty: 0 }], null);
    expect(lv(erased, 0).tiles[0]).toBeNull();
  });

  it('a stroke that changes no cell returns the same project', () => {
    const p = frozen();
    expect(paint(p, 0, [{ tx: 0, ty: 0 }], null)).toBe(p);
    expect(paint(p, 0, [{ tx: -1, ty: 0 }], 'grass')).toBe(p);
    const painted = paint(p, 0, [{ tx: 0, ty: 0 }], 'grass');
    expect(paint(deepFreeze(painted), 0, [{ tx: 0, ty: 0 }], 'grass')).toBe(painted);
  });

  it('undo after a brush stroke restores all cells; push after undo drops redo', () => {
    const h = new History(createEmptyProject('t'));
    const cells = [0, 1, 2, 3, 4].map((tx) => ({ tx, ty: 2 }));
    h.push(paint(h.current, 0, cells, 'grass'));
    expect(lv(h.current).tiles.filter((t) => t === 'grass')).toHaveLength(5);
    h.undo();
    expect(lv(h.current).tiles.every((t) => t === null)).toBe(true);
    h.push(renameLevel(h.current, 0, 'x'));
    expect(h.canRedo).toBe(false);
  });

  it('adds, renames, moves and deletes levels', () => {
    let p = frozen();
    p = addLevel(p);
    p = addLevel(deepFreeze(p));
    expect(p.levels.map((l) => l.id)).toEqual(['level-1', 'level-2', 'level-3']);
    expect(lv(p, 1).name).toBe('Level 2');
    expect(lv(p, 1).background).toBe('bg-sky');
    roundTrips(p);
    p = renameLevel(deepFreeze(p), 0, 'Start');
    p = moveLevel(deepFreeze(p), 0, 2);
    expect(p.levels.map((l) => l.id)).toEqual(['level-2', 'level-3', 'level-1']);
    expect(lv(p, 2).name).toBe('Start');
    p = deleteLevel(deepFreeze(p), 0);
    expect(p.levels).toHaveLength(2);
    roundTrips(p);
  });

  it('cannot delete the last level', () => {
    const p = frozen();
    expect(canDeleteLevel(p)).toBe(false);
    expect(() => deleteLevel(p, 0)).toThrow();
    expect(canDeleteLevel(addLevel(p))).toBe(true);
  });

  it('adds images and rejects duplicate ids', () => {
    const img: AssetRef = {
      id: 'img-1',
      kind: 'image',
      name: 'a.png',
      dataUrl: 'data:image/png;base64,AAAA',
      frameWidth: 16,
      frameHeight: 16,
      animations: { idle: { frames: [0], fps: 1 } },
    };
    const p = addImage(frozen(), img);
    expect(p.assets).toContainEqual(img);
    roundTrips(p);
    expect(() => addImage(deepFreeze(p), img)).toThrow();
  });

  it('keeps wide platforms inside the level when moved or widened', () => {
    const w = lv(createEmptyProject('t')).widthTiles;
    const { project, id } = placeObject(frozen(), 0, 'platform', 0, 0);
    const moved = moveObject(deepFreeze(project), 0, id, 99999, 0);
    expect(ob(moved).x).toBe((w - 3) * TS);
    const widened = setProp(deepFreeze(moved), 0, id, 'widthTiles', 6);
    expect(ob(widened).x).toBe((w - 6) * TS);
    roundTrips(widened);
  });

  it('returns the same project when nothing changes', () => {
    const { project, id } = placeObject(frozen(), 0, 'coin', TS, TS);
    const p = deepFreeze(project);
    expect(deleteObject(p, 0, 'nope')).toBe(p);
    expect(moveObject(p, 0, id, TS, TS)).toBe(p);
    expect(moveObject(p, 0, 'nope', 0, 0)).toBe(p);
    expect(setProp(p, 0, 'nope', 'points', 5)).toBe(p);
    expect(setProp(p, 0, id, 'points', 10)).toBe(p);
    expect(setObjectAsset(p, 0, id, null)).toBe(p);
    expect(setObjectAsset(p, 0, 'nope', 'coin')).toBe(p);
    expect(renameLevel(p, 0, lv(p).name)).toBe(p);
  });

  it('trims level names and keeps the old one when empty', () => {
    const p = frozen();
    expect(lv(renameLevel(p, 0, '  Start  ')).name).toBe('Start');
    expect(renameLevel(p, 0, '   ')).toBe(p);
  });

  it('makes project ids from time and chance', () => {
    expect(newProjectId(1_700_000_000_000, 0.5)).toMatch(/^proj-1700000000000-[a-z0-9]+$/);
    expect(newProjectId(1, 0.1)).not.toBe(newProjectId(1, 0.2));
    expect(newProjectId()).toMatch(/^proj-\d+-[a-z0-9]+$/);
  });

  it('sets the trimmed game title and keeps the old one when empty or unchanged', () => {
    const p = frozen(createEmptyProject('Alt'));
    expect(setTitle(p, '  Mein Hüpfspiel  ').meta.title).toBe('Mein Hüpfspiel');
    expect(setTitle(p, '   ')).toBe(p);
    expect(setTitle(p, ' Alt ')).toBe(p);
  });
});
