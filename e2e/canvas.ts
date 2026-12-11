import type { Locator } from '@playwright/test';

/** Number of distinct colours on a 2D canvas; a blank or single-colour canvas gives 0 or 1. */
export function colourCount(canvas: Locator): Promise<number> {
  return canvas.evaluate((el: HTMLCanvasElement) => {
    if (el.width === 0 || el.height === 0) return 0;
    const data = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data;
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4) {
      seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    }
    return seen.size;
  });
}
