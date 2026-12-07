// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyProject } from '../../src/format/load';
import { startGame } from '../../src/game/start';

// jsdom has neither Image.decode nor a 2D canvas context, so images and the renderer are replaced.
vi.mock('../../src/assets/images', () => ({ loadImages: () => Promise.resolve(new Map()) }));
vi.mock('../../src/render/canvas2d', () => ({
  createCanvas2dRenderer: () => ({
    begin() {},
    drawFrame() {},
    fillRect() {},
    text() {},
    end() {},
  }),
}));

function escape(): void {
  const e = new Event('keydown') as Event & { code: string };
  e.code = 'Escape';
  window.dispatchEvent(e);
}

afterEach(() => vi.restoreAllMocks());

describe('startGame', () => {
  it('leaves with Escape exactly once and releases the input', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const removed = vi.spyOn(window, 'removeEventListener');
    const onExit = vi.fn();
    await startGame(document.createElement('canvas'), createEmptyProject('t'), {
      resolveFile: (f) => f,
      onExit,
    });
    escape();
    escape();
    expect(onExit).toHaveBeenCalledTimes(1);
    const types = removed.mock.calls.map((c) => c[0]);
    expect(types).toEqual(expect.arrayContaining(['keydown', 'keyup', 'blur']));
  });

  it('ignores Escape without onExit', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const removed = vi.spyOn(window, 'removeEventListener');
    await startGame(document.createElement('canvas'), createEmptyProject('t'), {
      resolveFile: (f) => f,
    });
    escape();
    expect(removed.mock.calls.map((c) => c[0])).not.toContain('blur');
  });
});
