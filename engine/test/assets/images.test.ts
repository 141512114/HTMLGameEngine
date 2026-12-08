import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadImages } from '../../src/assets/images';
import { BUILTIN_ASSETS, BUILTIN_SHEETS } from '../../src/assets/manifest';
import { createEmptyProject } from '../../src/format/load';
import type { AssetRef } from '../../src/format/types';

const picture = (id: string, dataUrl: string): AssetRef => ({
  id,
  kind: 'image',
  name: id,
  dataUrl,
  frameWidth: 32,
  frameHeight: 32,
  animations: { idle: { frames: [0], fps: 6 } },
});

/** Stands in for the browser's decoder: a data URL containing "broken" fails. */
const decode = (src: string): Promise<HTMLImageElement> =>
  src.includes('broken') || src === 'builtin/bad.png'
    ? Promise.reject(new Error('decode failed'))
    : Promise.resolve({ width: 64, height: 32 } as HTMLImageElement);

afterEach(() => vi.restoreAllMocks());

describe('loadImages', () => {
  it('leaves out a picture that fails to load and names it in a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const project = {
      ...createEmptyProject('t'),
      assets: [picture('good', 'data:good'), picture('bad', 'data:broken')],
    };
    const map = await loadImages(project, (f) => f, decode);
    expect([...map.keys()]).toEqual(['good']);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('bad');
  });

  it('skips every asset of a builtin sheet that fails, but keeps the other sheets', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const [a, b] = Object.entries(BUILTIN_ASSETS).filter(([, d]) => d.sheet === 'characters');
    const other = Object.entries(BUILTIN_ASSETS).find(([, d]) => d.sheet !== 'characters');
    if (!a || !b || !other) throw new Error('The manifest needs two sheets');
    const project = {
      ...createEmptyProject('t'),
      assets: [a[0], b[0], other[0]].map((id): AssetRef => ({
        id,
        kind: 'builtin',
        builtinId: id,
      })),
    };
    const bad = BUILTIN_SHEETS['characters']?.file;
    const map = await loadImages(project, (f) => (f === bad ? 'builtin/bad.png' : f), decode);
    expect([...map.keys()]).toEqual([other[0]]);
  });
});
