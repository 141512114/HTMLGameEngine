import { TestBed } from '@angular/core/testing';
import { START_GAME } from './play-overlay';
import { Shell } from './shell';
import { Store } from './store';

describe('Shell while playing', () => {
  const startGame = vi.fn<typeof import('@hge/engine').startGame>();
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        { provide: START_GAME, useValue: startGame.mockResolvedValue({ stop: vi.fn() }) },
      ],
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('locks the editor and moves focus into the overlay', async () => {
    const fixture = TestBed.createComponent(Shell);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await fixture.whenStable();
    const editor = el.querySelector('.editor') as HTMLElement;
    expect(editor.hasAttribute('inert')).toBe(false);

    TestBed.inject(Store).setPlaying(true);
    await fixture.whenStable();
    expect(editor.hasAttribute('inert')).toBe(true);
    const overlay = el.querySelector('app-play-overlay');
    expect(overlay?.contains(document.activeElement)).toBe(true);
    expect(overlay?.querySelector('.editor')).toBeNull();
    el.remove();
  });

  it('returns focus to Play only after the inert lock is lifted', async () => {
    const fixture = TestBed.createComponent(Shell);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await fixture.whenStable();
    const editor = el.querySelector('.editor') as HTMLElement;
    const play = el.querySelector('.button--play') as HTMLButtonElement;
    const inertWhenFocused: boolean[] = [];
    const focus = play.focus.bind(play);
    play.focus = () => {
      inertWhenFocused.push(editor.hasAttribute('inert'));
      focus();
    };

    TestBed.inject(Store).setPlaying(true);
    await fixture.whenStable();
    inertWhenFocused.length = 0;
    startGame.mock.calls[0]?.[2]?.onExit?.();
    await fixture.whenStable();

    expect(editor.hasAttribute('inert')).toBe(false);
    expect(inertWhenFocused).toEqual([false]);
    expect(document.activeElement).toBe(play);
    el.remove();
  });
});
