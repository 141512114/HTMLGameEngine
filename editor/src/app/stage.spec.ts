import { TestBed } from '@angular/core/testing';
import { DEFAULT_TILE_SIZE } from '@hge/engine';
import { BLOCK_MIME } from './drag';
import { Stage } from './stage';
import { Store } from './store';

const TS = DEFAULT_TILE_SIZE;

/** jsdom has no DragEvent; a mouse event with a stubbed data transfer is enough for the handler. */
function dragEvent(type: string, data: Record<string, string>, x: number, y: number): MouseEvent {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
  const dataTransfer = {
    types: Object.keys(data),
    getData: (format: string) => data[format] ?? '',
    dropEffect: 'none',
  };
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  return event;
}

describe('Stage', () => {
  beforeEach(() => {
    // jsdom cannot draw; the stage skips drawing without a 2D context.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    // jsdom has no pointer capture either.
    Element.prototype.setPointerCapture = () => undefined;
  });

  afterEach(() => vi.restoreAllMocks());

  async function setup() {
    const store = TestBed.inject(Store);
    const fixture = TestBed.createComponent(Stage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const target = el.querySelector('canvas.overlay');
    if (!target) throw new Error('No overlay canvas');
    return { store, fixture, target };
  }

  it('drops a coin on the snapped cell and selects it', async () => {
    const { store, target } = await setup();
    const zoom = store.zoom();
    const before = store.project().levels[0]?.objects.length ?? 0;

    // Level pixel (3.5 tiles, 2.5 tiles) lands in cell (3, 2); the stage is at 0/0 in jsdom.
    const drop = dragEvent('drop', { [BLOCK_MIME]: 'coin' }, 3.5 * TS * zoom, 2.5 * TS * zoom);
    target.dispatchEvent(drop);

    const objects = store.project().levels[0]?.objects ?? [];
    expect(objects).toHaveLength(before + 1);
    const coin = objects.at(-1);
    expect(coin).toMatchObject({ type: 'coin', x: 3 * TS, y: 2 * TS });
    expect(store.selection()).toBe(coin?.id);
    expect(drop.defaultPrevented).toBe(true);
  });

  it('accepts only blocks while dragging over the stage', async () => {
    const { target } = await setup();
    const block = dragEvent('dragover', { [BLOCK_MIME]: '' }, 10, 10);
    target.dispatchEvent(block);
    expect(block.defaultPrevented).toBe(true);

    const file = dragEvent('dragover', { Files: '' }, 10, 10);
    target.dispatchEvent(file);
    expect(file.defaultPrevented).toBe(false);
  });

  it('ignores drops of anything else', async () => {
    const { store, target } = await setup();
    const before = store.project();
    target.dispatchEvent(dragEvent('drop', { 'text/plain': 'coin' }, 40, 40));
    target.dispatchEvent(dragEvent('drop', { [BLOCK_MIME]: 'ground' }, 40, 40));
    expect(store.project()).toBe(before);
  });

  /** jsdom has no PointerEvent; the handlers only read the button and the position. */
  const pointer = (target: Element, type: string, x: number, y: number, buttons = 1) =>
    target.dispatchEvent(
      new MouseEvent(type, { bubbles: true, button: 0, buttons, clientX: x, clientY: y }),
    );

  it('paints a whole stroke as one undo step', async () => {
    const { store, target } = await setup();
    const z = store.zoom();
    const before = store.project();
    store.setPaintTile('dirt');

    // From cell (0, 0) straight to cell (4, 0): the cells in between are filled too.
    pointer(target, 'pointerdown', 1, 1);
    pointer(target, 'pointermove', 4 * TS * z + 1, 1);
    expect(store.project()).toBe(before);
    pointer(target, 'pointerup', 4 * TS * z + 1, 1);

    expect(store.project().levels[0]?.tiles.slice(0, 5)).toEqual(Array(5).fill('dirt'));
    store.undo();
    expect(store.project()).toBe(before);
  });

  it('selects on click and moves by dragging', async () => {
    const { store, target } = await setup();
    const z = store.zoom();
    const coin = store.project().levels[0]?.objects.find((o) => o.type === 'coin');
    if (!coin) throw new Error('The demo level has no coin');
    const at = (x: number, y: number) => [(x + TS / 2) * z, (y + TS / 2) * z] as const;

    pointer(target, 'pointerdown', ...at(coin.x, coin.y));
    pointer(target, 'pointerup', ...at(coin.x, coin.y));
    expect(store.selection()).toBe(coin.id);
    expect(store.canUndo()).toBe(false);

    pointer(target, 'pointerdown', ...at(coin.x, coin.y));
    pointer(target, 'pointermove', ...at(coin.x + 2 * TS, coin.y - TS));
    pointer(target, 'pointerup', ...at(coin.x + 2 * TS, coin.y - TS));
    const moved = store.project().levels[0]?.objects.find((o) => o.id === coin.id);
    expect(moved).toMatchObject({ x: coin.x + 2 * TS, y: coin.y - TS });
    store.undo();
    expect(store.canUndo()).toBe(false);
  });

  it('ends a stroke when the button is found released without a pointerup', async () => {
    const { store, target } = await setup();
    const z = store.zoom();
    store.setPaintTile('dirt');

    pointer(target, 'pointerdown', 1, 1);
    // The release happened outside the page: the next move arrives without buttons.
    pointer(target, 'pointermove', 4 * TS * z + 1, 1, 0);
    pointer(target, 'pointermove', 6 * TS * z + 1, 1, 1);
    pointer(target, 'pointerup', 6 * TS * z + 1, 1);

    expect(store.project().levels[0]?.tiles.slice(0, 7)).toEqual([
      'dirt',
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    store.undo();
    expect(store.canUndo()).toBe(false);
  });

  it('drops a stroke when pointer capture is lost', async () => {
    const { store, target } = await setup();
    const before = store.project();
    store.setPaintTile('dirt');
    pointer(target, 'pointerdown', 1, 1);
    target.dispatchEvent(new MouseEvent('lostpointercapture'));
    pointer(target, 'pointerup', 1, 1);
    expect(store.project()).toBe(before);
  });
});

describe('Stage overlay', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps the overlay size when a redraw does not change it', async () => {
    // A 2D context whose methods do nothing, so the stage really draws.
    const noop = () => undefined;
    const ctx = new Proxy({}, { get: () => noop, set: () => true });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as CanvasRenderingContext2D,
    );
    const store = TestBed.inject(Store);
    const fixture = TestBed.createComponent(Stage);
    await fixture.whenStable();
    const overlay = (fixture.nativeElement as HTMLElement).querySelector('canvas.overlay');
    const width = vi.spyOn(HTMLCanvasElement.prototype, 'width', 'set');

    store.setGrid(false);
    await fixture.whenStable();
    expect(width.mock.contexts.filter((c) => c === overlay)).toHaveLength(0);

    store.setZoom(4);
    await fixture.whenStable();
    expect(width.mock.contexts.filter((c) => c === overlay)).toHaveLength(1);
  });
});
