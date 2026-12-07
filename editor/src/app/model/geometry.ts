import type { Level, PlacedObject } from '@hge/engine';

/** Top-left corner (in pixels) of the tile cell containing the pixel position. */
export function snapToTile(px: number, py: number, tileSize: number): { x: number; y: number } {
  return { x: Math.floor(px / tileSize) * tileSize, y: Math.floor(py / tileSize) * tileSize };
}

/** Keeps a tile-cell position (top-left, pixels) inside the level. */
export function clampToLevel(
  x: number,
  y: number,
  level: Level,
  tileSize: number,
): { x: number; y: number } {
  const maxX = (level.widthTiles - 1) * tileSize;
  const maxY = (level.heightTiles - 1) * tileSize;
  return { x: Math.min(maxX, Math.max(0, x)), y: Math.min(maxY, Math.max(0, y)) };
}

function widthInTiles(obj: PlacedObject): number {
  const w = obj.type === 'platform' ? obj.props['widthTiles'] : 1;
  return typeof w === 'number' ? w : 1;
}

/** The topmost object (last in the list) whose cell(s) contain the pixel position. */
export function objectAt(
  level: Level,
  x: number,
  y: number,
  tileSize: number,
): PlacedObject | null {
  for (const o of [...level.objects].reverse()) {
    if (x >= o.x && x < o.x + widthInTiles(o) * tileSize && y >= o.y && y < o.y + tileSize) {
      return o;
    }
  }
  return null;
}
