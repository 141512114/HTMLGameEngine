import type { AssetRef, TextKey } from '@hge/engine';

export type ImageCheck = { ok: true } | { ok: false; reason: TextKey };

export const MAX_IMAGE_BYTES = 1024 * 1024;
export const MAX_IMAGE_SIDE = 1024;
/** Frames per second of every sequence; the editor offers no tempo setting (L3). */
export const IMAGE_FPS = 8;

/** Checks a chosen file before it is shown; `dims` is null when it could not be read. */
export function checkImage(
  file: { type: string; size: number },
  dims: { width: number; height: number } | null,
): ImageCheck {
  if (file.type !== 'image/png') return { ok: false, reason: 'editor.imageNotPng' };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, reason: 'editor.imageTooBig' };
  if (!dims || dims.width < 1 || dims.height < 1) {
    return { ok: false, reason: 'editor.imageUnreadable' };
  }
  if (dims.width > MAX_IMAGE_SIDE || dims.height > MAX_IMAGE_SIDE) {
    return { ok: false, reason: 'editor.imageTooLarge' };
  }
  return { ok: true };
}

/** Columns and rows of the frame grid, or null when the frame size does not fit the image. */
export function frameGrid(
  width: number,
  height: number,
  frameWidth: number,
  frameHeight: number,
): { columns: number; rows: number } | null {
  if (![width, height, frameWidth, frameHeight].every((n) => Number.isInteger(n) && n > 0)) {
    return null;
  }
  if (width % frameWidth !== 0 || height % frameHeight !== 0) return null;
  return { columns: width / frameWidth, rows: height / frameHeight };
}

export function buildImageAsset(input: {
  id: string;
  name: string;
  dataUrl: string;
  frameWidth: number;
  frameHeight: number;
  idle: number[];
  run: number[];
  jump: number[];
  facesLeft: boolean;
}): Extract<AssetRef, { kind: 'image' }> {
  const sorted = (frames: number[]): number[] => [...frames].sort((a, b) => a - b);
  const idle = input.idle.length > 0 ? sorted(input.idle) : [0];
  const seq = (frames: number[]) => ({
    frames: frames.length > 0 ? sorted(frames) : idle,
    fps: IMAGE_FPS,
  });
  const asset: Extract<AssetRef, { kind: 'image' }> = {
    id: input.id,
    kind: 'image',
    name: input.name,
    dataUrl: input.dataUrl,
    frameWidth: input.frameWidth,
    frameHeight: input.frameHeight,
    animations: { idle: seq(idle), run: seq(input.run), jump: seq(input.jump) },
  };
  if (input.facesLeft) asset.facesLeft = true;
  return asset;
}
