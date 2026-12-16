// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyProject } from '../../src/format/load';
import { startGame } from '../../src/game/start';
import * as images from '../../src/assets/images';

// jsdom has neither Image.decode nor a 2D canvas context, so images and the renderer are replaced.
vi.mock('../../src/assets/images', () => ({ loadImages: vi.fn() }));
vi.mock('../../src/render/canvas2d', () => ({
  createCanvas2dRenderer: () => ({
    begin() {},
    drawFrame() {},
    setAlpha() {},
    fillRect() {},
    text() {},
    textWidth: () => 0,
    end() {},
  }),
}));

function key(code: string): void {
  const e = new Event('keydown') as Event & { code: string };
  e.code = code;
  window.dispatchEvent(e);
}

function spies() {
  const added = vi.spyOn(window, 'addEventListener');
  const removed = vi.spyOn(window, 'removeEventListener');
  /** Handlers that were added and never removed again. */
  const leaked = () =>
    added.mock.calls.filter(
      ([type, fn]) => !removed.mock.calls.some((c) => c[0] === type && c[1] === fn),
    );
  return { added, removed, leaked };
}

function setup(): void {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.mocked(images.loadImages).mockResolvedValue(new Map());
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
}

const opts = { resolveFile: (f: string) => f };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('startGame', () => {
  it('leaves with Escape exactly once and removes the very same handlers', async () => {
    setup();
    const { added, removed, leaked } = spies();
    const onExit = vi.fn();
    await startGame(document.createElement('canvas'), createEmptyProject('t'), { ...opts, onExit });
    const escapeHandler = added.mock.calls.find((c) => c[0] === 'keydown')?.[1];
    key('Escape');
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(removed.mock.calls.some((c) => c[0] === 'keydown' && c[1] === escapeHandler)).toBe(true);
    expect(leaked()).toEqual([]);
    key('Escape');
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('ignores Escape without onExit', async () => {
    setup();
    const { removed } = spies();
    await startGame(document.createElement('canvas'), createEmptyProject('t'), opts);
    key('Escape');
    expect(removed.mock.calls.map((c) => c[0])).not.toContain('blur');
  });

  it('registers no Escape listener at all without onExit', async () => {
    setup();
    const { added } = spies();
    const keydowns = (): number => added.mock.calls.filter((c) => c[0] === 'keydown').length;
    await startGame(document.createElement('canvas'), createEmptyProject('t'), opts);
    const without = keydowns();
    added.mockClear();
    await startGame(document.createElement('canvas'), createEmptyProject('t'), {
      ...opts,
      onExit: () => undefined,
    });
    // The input and the audio unlock listen to keys anyway; onExit adds exactly the Escape one.
    expect(keydowns()).toBe(without + 1);
  });

  it('starts although one picture of the project cannot be loaded', async () => {
    setup();
    const actual = await vi.importActual<typeof images>('../../src/assets/images');
    vi.mocked(images.loadImages).mockImplementation(actual.loadImages);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal(
      'Image',
      class {
        width = 32;
        height = 32;
        src = '';
        decode(): Promise<void> {
          return this.src.includes('broken') ? Promise.reject(new Error('x')) : Promise.resolve();
        }
      },
    );
    const project = {
      ...createEmptyProject('t'),
      assets: [
        {
          id: 'bad',
          kind: 'image' as const,
          name: 'bad',
          dataUrl: 'data:image/png;base64,broken',
          frameWidth: 32,
          frameHeight: 32,
          animations: { idle: { frames: [0], fps: 6 } },
        },
      ],
    };
    const canvas = document.createElement('canvas');
    const ctx = { fillText: vi.fn(), fillRect: vi.fn() };
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    await startGame(canvas, project, opts);
    expect(ctx.fillText).not.toHaveBeenCalled();
  });

  it('shows game.loadFailed when the project itself is invalid', async () => {
    setup();
    const canvas = document.createElement('canvas');
    const ctx = { fillText: vi.fn(), fillRect: vi.fn() };
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    await startGame(canvas, { nonsense: true }, opts);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('adds no listeners when stopped while images are still loading', async () => {
    setup();
    let resolve!: (m: Map<string, images.ImageAsset>) => void;
    vi.mocked(images.loadImages).mockReturnValue(new Promise((r) => (resolve = r)));
    const { leaked } = spies();
    const pending = startGame(document.createElement('canvas'), createEmptyProject('t'), {
      ...opts,
      onExit: vi.fn(),
    });
    const handle = await Promise.race([pending, Promise.resolve(null)]);
    expect(handle).toBeNull();
    // stop() is only reachable after startGame resolves, so exit via Escape during loading.
    key('Escape');
    resolve(new Map());
    await pending;
    expect(leaked()).toEqual([]);
  });

  it('lets Escape leave the error screen after a load failure', async () => {
    setup();
    const { leaked } = spies();
    const onExit = vi.fn();
    const canvas = document.createElement('canvas');
    await startGame(canvas, { formatVersion: 'garbage' }, { ...opts, onExit });
    key('Escape');
    key('Escape');
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(leaked()).toEqual([]);
  });
});
