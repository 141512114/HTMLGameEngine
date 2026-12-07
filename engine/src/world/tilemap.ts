import type { Level } from '../format/types';

export class Tilemap {
  readonly widthPx: number;
  readonly heightPx: number;

  constructor(
    private readonly level: Level,
    readonly tileSize: number,
  ) {
    this.widthPx = level.widthTiles * tileSize;
    this.heightPx = level.heightTiles * tileSize;
  }

  /** Outside the level: left, right and top are solid, below is open. */
  isSolidAt(tx: number, ty: number): boolean {
    if (tx < 0 || tx >= this.level.widthTiles || ty < 0) return true;
    if (ty >= this.level.heightTiles) return false;
    return this.level.tiles[ty * this.level.widthTiles + tx] != null;
  }
}
