import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  // jsdom cannot draw; the stage skips drawing without a 2D context.
  beforeEach(() => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
  afterEach(() => vi.restoreAllMocks());

  it('shows the editor title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const heading = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(heading?.textContent?.trim()).toBe('Spielbaukasten');
  });

  it('takes the tab title from the text file', () => {
    TestBed.createComponent(App);
    expect(document.title).toBe('Spielbaukasten');
  });
});
