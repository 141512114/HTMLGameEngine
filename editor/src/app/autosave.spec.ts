import type { MockInstance } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { createEmptyProject } from '@hge/engine';
import { Autosave } from './autosave';
import { renameLevel } from './model/doc';
import { MemoryBackend, ProjectStorage, STORAGE_BACKEND } from './storage';
import { Store } from './store';

describe('Autosave', () => {
  let store: Store;
  let autosave: Autosave;
  let save: MockInstance<ProjectStorage['save']>;

  /** Runs pending effects and lets the awaited save settle. */
  const settle = async (): Promise<void> => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(0);
  };
  const rename = (name: string): void => store.change((p) => renameLevel(p, 0, name));

  beforeEach(async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: new MemoryBackend() }],
    });
    store = TestBed.inject(Store);
    save = vi.spyOn(TestBed.inject(ProjectStorage), 'save');
    autosave = TestBed.inject(Autosave);
    store.open(createEmptyProject('Test'), 'proj-1');
    await settle();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('saves an opened project right away', () => {
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenLastCalledWith('proj-1', store.project());
  });

  it('does not save a stored project that was only opened, but saves the first edit', async () => {
    const stored = createEmptyProject('Gespeichert');
    store.showStart();
    save.mockClear();
    autosave.markSaved('proj-2', stored);
    store.open(stored, 'proj-2');
    await settle();
    await vi.advanceTimersByTimeAsync(2000);
    expect(save).not.toHaveBeenCalled();

    rename('Neu');
    await settle();
    await vi.advanceTimersByTimeAsync(800);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenLastCalledWith('proj-2', store.project());
  });

  it('saves nothing while the start screen shows', async () => {
    store.showStart();
    save.mockClear();
    rename('Neu');
    await settle();
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).not.toHaveBeenCalled();
  });

  it('saves once, 800 ms after a change', async () => {
    save.mockClear();
    rename('Neu');
    await settle();
    await vi.advanceTimersByTimeAsync(799);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenLastCalledWith('proj-1', store.project());
  });

  it('saves three quick changes once', async () => {
    save.mockClear();
    for (const name of ['A', 'B', 'C']) {
      rename(name);
      await settle();
      await vi.advanceTimersByTimeAsync(300);
    }
    await vi.advanceTimersByTimeAsync(800);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.lastCall?.[1].levels[0]?.name).toBe('C');
  });

  it('saves at once when the page is hidden', async () => {
    save.mockClear();
    rename('Neu');
    await settle();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(save).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('saves at once when the page is left', async () => {
    save.mockClear();
    rename('Neu');
    await settle();
    window.dispatchEvent(new Event('pagehide'));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('flushes only when something is unsaved', async () => {
    save.mockClear();
    await autosave.flush();
    expect(save).not.toHaveBeenCalled();
    rename('Neu');
    await autosave.flush();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('turns the hint on when saving fails, without throwing', async () => {
    save.mockRejectedValue(new Error('QuotaExceededError'));
    expect(autosave.autosaveOff()).toBe(false);
    rename('Neu');
    await expect(autosave.flush()).resolves.toBeUndefined();
    expect(autosave.autosaveOff()).toBe(true);
  });

  it('turns the hint off again once saving works', async () => {
    save.mockRejectedValueOnce(new Error('QuotaExceededError'));
    rename('A');
    await autosave.flush();
    rename('B');
    await autosave.flush();
    expect(autosave.autosaveOff()).toBe(false);
  });
});
