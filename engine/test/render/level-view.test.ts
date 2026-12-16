import { describe, expect, it } from 'vitest';
import type { ImageAsset } from '../../src/assets/images';
import { createEmptyProject } from '../../src/format/load';
import { GameSession } from '../../src/game/session';
import { drawLevelView, drawSession } from '../../src/render/draw';
import type { Renderer } from '../../src/render/renderer';

function recorder() {
  const log: string[] = [];
  const r: Renderer = {
    begin: () => log.push('begin'),
    drawFrame: (img) => log.push(`frame:${(img.image as unknown as string) ?? ''}`),
    setAlpha: (a) => log.push(`alpha:${a}`),
    fillRect: () => log.push('rect'),
    text: () => log.push('text'),
    textWidth: () => 0,
    end: () => log.push('end'),
  };
  return { r, log };
}

function img(name: string): ImageAsset {
  return {
    image: name as unknown as CanvasImageSource,
    frameWidth: 16,
    frameHeight: 16,
    columns: 1,
    animations: {},
    facesLeft: false,
  };
}

describe('drawLevelView', () => {
  const p = createEmptyProject('t');
  const level = p.levels[0]!;
  level.tiles[0] = 'ground';
  level.tiles[level.widthTiles * 5 + 39] = 'ground'; // far right, outside the game view
  level.objects.push({ id: 'c1', type: 'coin', x: 300, y: 20, props: { points: 10 } });
  const images = new Map([
    ['ground', img('tile')],
    ['coin', img('coin')],
  ]);

  it('draws the whole level without text', () => {
    const { r, log } = recorder();
    drawLevelView(r, p, 0, images);
    expect(log.filter((l) => l === 'frame:tile')).toHaveLength(2);
    expect(log.filter((l) => l === 'frame:coin')).toHaveLength(1);
    expect(log).not.toContain('text');
  });

  it('level view shows hidden objects translucent', () => {
    const q = createEmptyProject('t');
    q.levels[0]!.objects.push({
      id: 'c1',
      type: 'coin',
      x: 20,
      y: 20,
      props: { points: 10, hidden: true },
    });
    const { r, log } = recorder();
    drawLevelView(r, q, 0, images);
    const i = log.indexOf('frame:coin');
    expect(log[i - 1]).toBe('alpha:0.4');
    expect(log[i + 1]).toBe('alpha:1');
  });

  it('drawSession still draws the HUD text', () => {
    const { r, log } = recorder();
    drawSession(r, new GameSession(p), images, 0);
    expect(log.filter((l) => l === 'text').length).toBeGreaterThanOrEqual(2);
  });
});
