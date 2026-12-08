import { BLOCK_SPECS, type BlockType } from '@hge/engine';

/** Data type of a block dragged from the library; the value is the block type. */
export const BLOCK_MIME = 'application/x-hge-block';

/**
 * While dragging, browsers only reveal the data types, not the values. This second type
 * carries the block type in its name so the stage can preview the right width.
 */
const HINT_PREFIX = `${BLOCK_MIME}-`;

export type PlaceableType = Exclude<BlockType, 'ground'>;

export function isPlaceable(type: string): type is PlaceableType {
  return type !== 'ground' && Object.hasOwn(BLOCK_SPECS, type);
}

export function writeBlockDrag(data: DataTransfer, type: PlaceableType): void {
  data.setData(BLOCK_MIME, type);
  data.setData(HINT_PREFIX + type, '');
  data.effectAllowed = 'copy';
}

export function isBlockDrag(data: DataTransfer | null): boolean {
  return data?.types.includes(BLOCK_MIME) ?? false;
}

/** The dragged block type as far as it is known during `dragover`. */
export function draggedTypeHint(data: DataTransfer): PlaceableType | null {
  for (const format of data.types) {
    if (!format.startsWith(HINT_PREFIX)) continue;
    const type = format.slice(HINT_PREFIX.length);
    if (isPlaceable(type)) return type;
  }
  return null;
}
