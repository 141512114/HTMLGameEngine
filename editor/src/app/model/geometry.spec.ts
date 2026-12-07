import { DEFAULT_TILE_SIZE, createEmptyProject, type Level, type PlacedObject } from '@hge/engine';
import { clampToLevel, objectAt, pointToLevel, snapToTile } from './geometry';

const TS = DEFAULT_TILE_SIZE;
const level = (): Level => {
  const l = createEmptyProject('x').levels[0];
  if (!l) throw new Error('no level');
  return l;
};
const obj = (id: string, type: PlacedObject['type'], x: number, y: number, w?: number) =>
  ({ id, type, x, y, props: w === undefined ? {} : { widthTiles: w } }) as PlacedObject;

describe('geometry', () => {
  it('snaps to the top-left corner of the tile', () => {
    expect(snapToTile(2 * TS + 3, TS + 1, TS)).toEqual({ x: 2 * TS, y: TS });
    expect(snapToTile(-1, 0, TS)).toEqual({ x: -TS, y: 0 });
  });

  it('clamps into the level', () => {
    const l = level();
    expect(clampToLevel(-50, -5, l, TS)).toEqual({ x: 0, y: 0 });
    expect(clampToLevel(99999, 99999, l, TS)).toEqual({
      x: (l.widthTiles - 1) * TS,
      y: (l.heightTiles - 1) * TS,
    });
  });

  it('clamps wide objects by their width', () => {
    const l = level();
    expect(clampToLevel(99999, 0, l, TS, 3).x).toBe((l.widthTiles - 3) * TS);
    expect(clampToLevel(99999, 0, l, TS, l.widthTiles + 5).x).toBe(0);
  });

  it('finds the topmost object', () => {
    const l = {
      ...level(),
      objects: [obj('a', 'coin', 2 * TS, 2 * TS), obj('b', 'coin', 2 * TS, 2 * TS)],
    };
    expect(objectAt(l, 2 * TS + 4, 2 * TS + 4, TS)?.id).toBe('b');
    expect(objectAt(l, 10, 10, TS)).toBeNull();
  });

  it('hits platforms over their whole width', () => {
    const l = { ...level(), objects: [obj('p', 'platform', 2 * TS, 2 * TS, 3)] };
    expect(objectAt(l, 2 * TS + 2 * TS + 5, 2 * TS + 4, TS)?.id).toBe('p');
    expect(objectAt(l, 2 * TS + 3 * TS, 2 * TS + 4, TS)).toBeNull();
  });

  it('converts a point on the zoomed stage to level pixels', () => {
    for (const zoom of [1, 2, 3, 4]) {
      expect(pointToLevel(36 * zoom, 18 * zoom, zoom)).toEqual({ x: 36, y: 18 });
    }
    expect(pointToLevel(5, 3, 2)).toEqual({ x: 2.5, y: 1.5 });
  });
});
