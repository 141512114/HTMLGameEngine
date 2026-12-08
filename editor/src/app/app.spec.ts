import { TestBed } from '@angular/core/testing';
import { createDemoProject } from '@hge/engine';
import { App } from './app';
import { MemoryBackend, STORAGE_BACKEND } from './storage';
import { Store } from './store';

describe('App', () => {
  // jsdom cannot draw; the stage skips drawing without a 2D context.
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: new MemoryBackend() }],
    });
  });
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

  it('starts on the start screen and shows the editor once a project is open', async () => {
    const fixture = TestBed.createComponent(App);
    const el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(el.querySelector('app-start-screen')).not.toBeNull();
    expect(el.querySelector('app-shell')).toBeNull();

    TestBed.inject(Store).open(createDemoProject(), 'proj-1');
    await fixture.whenStable();
    expect(el.querySelector('app-start-screen')).toBeNull();
    expect(el.querySelector('app-shell')).not.toBeNull();
  });
});
