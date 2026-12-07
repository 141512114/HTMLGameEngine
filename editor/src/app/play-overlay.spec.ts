import { TestBed } from '@angular/core/testing';
import { PlayOverlay, START_GAME } from './play-overlay';
import { Store } from './store';

describe('PlayOverlay', () => {
  const stop = vi.fn();
  const startGame = vi.fn<typeof import('@hge/engine').startGame>();
  let store: Store;

  beforeEach(() => {
    stop.mockReset();
    startGame.mockReset().mockResolvedValue({ stop });
    TestBed.configureTestingModule({ providers: [{ provide: START_GAME, useValue: startGame }] });
    store = TestBed.inject(Store);
    store.setLevel(1);
    store.setPlaying(true);
  });

  it('starts the real engine with the current project and level', async () => {
    const fixture = TestBed.createComponent(PlayOverlay);
    await fixture.whenStable();
    expect(startGame).toHaveBeenCalledTimes(1);
    const [canvas, project, opts] = startGame.mock.calls[0] as Parameters<
      typeof import('@hge/engine').startGame
    >;
    expect(canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(project).toBe(store.project());
    expect(opts?.startLevel).toBe(1);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Esc: zurück zum Editor');
  });

  it('leaves play mode on exit and keeps the level', async () => {
    const fixture = TestBed.createComponent(PlayOverlay);
    await fixture.whenStable();
    startGame.mock.calls[0]?.[2]?.onExit?.();
    expect(store.playing()).toBe(false);
    expect(store.levelIndex()).toBe(1);
  });

  it('stops the game when destroyed while playing', async () => {
    const fixture = TestBed.createComponent(PlayOverlay);
    await fixture.whenStable();
    fixture.destroy();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('stops a game that finished loading after the overlay was destroyed', async () => {
    let finish: (h: { stop: () => void }) => void = () => undefined;
    startGame.mockReset().mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const fixture = TestBed.createComponent(PlayOverlay);
    await fixture.whenStable();
    fixture.destroy();
    expect(stop).not.toHaveBeenCalled();
    finish({ stop });
    await Promise.resolve();
    await Promise.resolve();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
