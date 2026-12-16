import { describe, expect, it } from 'vitest';
import { BUILTIN_ASSETS } from '../../src/assets/manifest';
import type { ImageAsset } from '../../src/assets/images';
import { createEmptyProject } from '../../src/format/load';
import { GameSession } from '../../src/game/session';
import { drawSession, drawWorld, isMirrored } from '../../src/render/draw';
import type { Renderer } from '../../src/render/renderer';
import { World } from '../../src/world/world';

describe('sprite direction', () => {
  it('mirrors right-facing art when the entity looks left', () => {
    expect(isMirrored(-1, false)).toBe(true);
    expect(isMirrored(1, false)).toBe(false);
  });

  it('mirrors left-facing art when the entity looks right', () => {
    expect(isMirrored(1, true)).toBe(true);
    expect(isMirrored(-1, true)).toBe(false);
  });

  it('marks the Kenney characters as facing left', () => {
    expect(BUILTIN_ASSETS['player']?.facesLeft).toBe(true);
    expect(BUILTIN_ASSETS['enemy-slime']?.facesLeft).toBe(true);
  });
});

describe('hidden entities', () => {
  it('skips hidden entities', () => {
    const p = createEmptyProject('t');
    p.levels[0]!.objects.push({
      id: 'c1',
      type: 'coin',
      x: 0,
      y: 0,
      props: { points: 10, hidden: true },
    });
    const world = new World(p, 0);
    let frames = 0;
    const r: Renderer = {
      begin() {},
      drawFrame: () => frames++,
      setAlpha() {},
      fillRect() {},
      text() {},
      textWidth: () => 0,
      end() {},
    };
    const coin: ImageAsset = {
      image: 'coin' as unknown as CanvasImageSource,
      frameWidth: 16,
      frameHeight: 16,
      columns: 1,
      animations: {},
      facesLeft: false,
    };
    drawWorld(r, world, world.level, new Map([['coin', coin]]), { x: 0, y: 0 }, 0);
    expect(frames).toBe(0);
  });
});

describe('session text', () => {
  function textSession(text: string): GameSession {
    const p = createEmptyProject('t');
    p.levels[0]!.objects.push({ id: 'p', type: 'player', x: 0, y: 0, props: { lives: 3 } });
    p.levels[0]!.rules = [
      { id: 'r', when: { kind: 'level-start' }, then: { kind: 'show-text', text } },
    ];
    return new GameSession(p);
  }
  function draw(s: GameSession, charWidth = 7) {
    const rects: number[][] = [];
    const texts: unknown[][] = [];
    const r: Renderer = {
      begin() {},
      drawFrame() {},
      setAlpha() {},
      fillRect: (x, y, w, h) => rects.push([x, y, w, h]),
      text: (...a) => texts.push(a),
      textWidth: (t) => [...t].length * charWidth,
      end() {},
    };
    drawSession(r, s, new Map(), 0);
    return { rects, texts };
  }

  it('draws session text on a box', () => {
    const s = textSession('Geheimgang!');
    const { rects, texts } = draw(s);
    expect(texts).toContainEqual(['Geheimgang!', s.world.settings.width / 2, 40, 'center']);
    // The box is as wide as the renderer measures the text, plus padding.
    expect(rects.some((q) => q[2] === 11 * 7 + 8)).toBe(true);
  });

  it('keeps a text box with wide emoji within the screen width', () => {
    const s = textSession('🎉'.repeat(60));
    const box = draw(s, 20).rects.find((q) => q[1] === 36)!;
    expect(box[0]).toBe(0);
    expect(box[2]).toBe(s.world.settings.width);
  });
});
