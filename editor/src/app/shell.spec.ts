import { TestBed } from '@angular/core/testing';
import { START_GAME } from './play-overlay';
import { Shell } from './shell';
import { Store } from './store';

describe('Shell while playing', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [{ provide: START_GAME, useValue: vi.fn().mockResolvedValue({ stop: vi.fn() }) }],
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
});
