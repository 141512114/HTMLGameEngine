import type { Level, PlacedObject } from '@hge/engine';

/** Top-left corner (in pixels) of the tile cell containing the pixel position. */
export function snapToTile(px: number, py: number, tileSize: number): { x: number; y: number } {
  return { x: Math.floor(px / tileSize) * tileSize, y: Math.floor(py / tileSize) * tileSize };
}

/** Level pixel under a point on the stage, which is shown `zoom` times enlarged. */
export function pointToLevel(
  offsetX: number,
  offsetY: number,
  zoom: number,
): { x: number; y: number } {
  return { x: offsetX / zoom, y: offsetY / zoom };
}

/** Keeps an object of `widthTiles` tiles (top-left, pixels) fully inside the level. */
export function clampToLevel(
  x: number,
  y: number,
  level: Level,
  tileSize: number,
  widthTiles = 1,
): { x: number; y: number } {
  const maxX = Math.max(0, (level.widthTiles - widthTiles) * tileSize);
  const maxY = (level.heightTiles - 1) * tileSize;
  return { x: Math.min(maxX, Math.max(0, x)), y: Math.min(maxY, Math.max(0, y)) };
}

/** Width in tiles: platforms span `widthTiles`, everything else one tile. */
export function widthInTiles(obj: Pick<PlacedObject, 'type' | 'props'>): number {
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

/** Safari refuses canvases above 16,777,216 pixels; stay below with some margin. */
export const MAX_CANVAS_PIXELS = 16_000_000;

/** Device pixels per level pixel for the overlay: zoom times pixel density, capped to fit. */
export function overlayScale(levelW: number, levelH: number, zoom: number, dpr: number): number {
  // +1 per side leaves room for rounding the canvas size to whole pixels.
  const cap = Math.sqrt(MAX_CANVAS_PIXELS / ((levelW + 1) * (levelH + 1)));
  return Math.min(zoom * dpr, cap);
}
