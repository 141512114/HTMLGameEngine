import { ApplicationRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { createDemoProject, createEmptyProject, t } from '@hge/engine';
import { App } from './app';
import { Autosave } from './autosave';
import { DOWNLOADER } from './downloader';
import { EXPORT_SOURCE, type ExportSource } from './export';
import { BLOCK_MIME } from './drag';
import { renameLevel, setTitle } from './model/doc';
import { fileNameFor, parseProjectFile } from './model/project-file';
import { START_GAME } from './play-overlay';
import { Shell } from './shell';
import { CONFIRM, FILE_TEXT } from './start-screen';
import { MemoryBackend, ProjectStorage, STORAGE_BACKEND, type StorageBackend } from './storage';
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

describe('Shell page guards', () => {
  const mount = async (): Promise<{ el: HTMLElement; store: Store }> => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: new MemoryBackend() }],
    });
    const store = TestBed.inject(Store);
    store.open(createDemoProject(), 'proj-test');
    const fixture = TestBed.createComponent(Shell);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await fixture.whenStable();
    return { el, store };
  };
  afterEach(() => vi.restoreAllMocks());
  const button = (root: HTMLElement, text: string): HTMLButtonElement => {
    const found = [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
    if (!found) throw new Error(`No button "${text}"`);
    return found;
  };

  const drag = (type: string, types: string[]): Event => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { types } });
    document.body.dispatchEvent(event);
    return event;
  };

  it('stops the browser from opening dropped files', async () => {
    const { el } = await mount();
    expect(drag('dragover', ['Files']).defaultPrevented).toBe(true);
    expect(drag('drop', ['Files']).defaultPrevented).toBe(true);
    el.remove();
  });

  it('leaves block drags from the library alone', async () => {
    const { el } = await mount();
    expect(drag('dragover', [BLOCK_MIME]).defaultPrevented).toBe(false);
    expect(drag('drop', [BLOCK_MIME]).defaultPrevented).toBe(false);
    el.remove();
  });

  const unload = (): Event => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event;
  };

  it('does not warn before unloading while autosave works', async () => {
    const { el, store } = await mount();
    store.change((p) => renameLevel(p, 0, 'Neu'));
    expect(unload().defaultPrevented).toBe(false);
    el.remove();
  });

  it('warns before unloading with unsaved edits once autosave is off', async () => {
    const { el, store } = await mount();
    vi.spyOn(TestBed.inject(ProjectStorage), 'save').mockRejectedValue(new Error('full'));
    expect(unload().defaultPrevented).toBe(false);
    store.change((p) => renameLevel(p, 0, 'Neu'));
    await TestBed.inject(Autosave).flush();
    expect(unload().defaultPrevented).toBe(true);
    el.remove();
  });

  it('says in the header when autosave is off', async () => {
    const { el, store } = await mount();
    expect(el.querySelector('.saving')).toBeNull();
    vi.spyOn(TestBed.inject(ProjectStorage), 'save').mockRejectedValue(new Error('full'));
    store.change((p) => renameLevel(p, 0, 'Neu'));
    await TestBed.inject(Autosave).flush();
    TestBed.tick();
    expect(el.querySelector('.saving[role="alert"]')?.textContent).toContain(
      t('editor.autosaveOff'),
    );
    el.remove();
  });

  it('saves at once and goes back to the projects with "Meine Projekte"', async () => {
    const { el, store } = await mount();
    const save = vi.spyOn(TestBed.inject(ProjectStorage), 'save');
    store.change((p) => renameLevel(p, 0, 'Neu'));
    const back = [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === t('editor.myProjects'),
    );
    back?.click();
    expect(save).toHaveBeenCalledWith('proj-test', store.project());
    await new Promise((r) => setTimeout(r));
    expect(store.screen()).toBe('start');
  });

  it('no longer offers a new project in the editor header', async () => {
    const { el } = await mount();
    expect(el.querySelector('.top')?.textContent).not.toContain(t('editor.newProject'));
  });

  it('renames the game from the title field as an undoable change', async () => {
    const { el, store } = await mount();
    const field = el.querySelector<HTMLInputElement>('input.game-title');
    expect(field?.value).toBe(t('demo.title'));
    expect(field?.labels?.[0]?.textContent?.trim()).toBe(t('editor.gameTitle'));

    field!.value = '  Mein Hüpfspiel ';
    field!.dispatchEvent(new Event('change'));
    expect(store.project().meta.title).toBe('Mein Hüpfspiel');
    expect(store.canUndo()).toBe(true);
    await TestBed.inject(ApplicationRef).whenStable();

    field!.value = '  ';
    field!.dispatchEvent(new Event('change'));
    expect(store.project().meta.title).toBe('Mein Hüpfspiel');
    expect(field?.value).toBe('Mein Hüpfspiel');

    store.undo();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(field?.value).toBe(t('demo.title'));
  });

  it('goes back to the projects even when saving hangs', async () => {
    const { el, store } = await mount();
    vi.spyOn(TestBed.inject(ProjectStorage), 'save').mockReturnValue(new Promise(() => undefined));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      store.change((p) => renameLevel(p, 0, 'Neu'));
      button(el, t('editor.myProjects')).click();
      await vi.advanceTimersByTimeAsync(1999);
      expect(store.screen()).toBe('editor');
      await vi.advanceTimersByTimeAsync(1);
      expect(store.screen()).toBe('start');
    } finally {
      vi.useRealTimers();
    }
    el.remove();
  });

  it('keeps an edit made just before switching projects under the right project', async () => {
    const { el, store } = await mount();
    const storage = TestBed.inject(ProjectStorage);
    const other = createEmptyProject('Anderes');
    store.change((p) => renameLevel(p, 0, 'Schnell'));
    button(el, t('editor.myProjects')).click();
    await new Promise((r) => setTimeout(r));
    store.open(other, 'proj-other');
    TestBed.tick();
    await new Promise((r) => setTimeout(r, 900));

    expect((await storage.load('proj-test'))?.levels[0]?.name).toBe('Schnell');
    expect(await storage.load('proj-other')).toEqual(other);
    el.remove();
  });

  it('moves the focus to the game title when the editor opens', async () => {
    const { el } = await mount();
    expect(document.activeElement).toBe(el.querySelector('input.game-title'));
    el.remove();
  });
});

describe('Shell export', () => {
  const save = vi.fn<(blob: Blob, name: string) => void>();
  const mount = async (
    source: ExportSource,
  ): Promise<{ el: HTMLElement; fixture: ComponentFixture<Shell> }> => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        { provide: STORAGE_BACKEND, useValue: new MemoryBackend() },
        { provide: DOWNLOADER, useValue: { save } },
        { provide: EXPORT_SOURCE, useValue: source },
      ],
    });
    TestBed.inject(Store).open(setTitle(createDemoProject(), 'Käfer: Teil 1'), 'proj-test');
    const fixture = TestBed.createComponent(Shell);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await fixture.whenStable();
    return { el, fixture };
  };
  const source: ExportSource = {
    text: () => Promise.resolve('void 0;'),
    bytes: () => Promise.resolve(new Uint8Array([1])),
  };
  const exportButton = (el: HTMLElement): HTMLButtonElement =>
    [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === t('editor.export'),
    ) as HTMLButtonElement;
  beforeEach(() => save.mockReset());
  afterEach(() => vi.restoreAllMocks());

  it('downloads the game as <title>.zip', async () => {
    const { el, fixture } = await mount(source);
    exportButton(el).click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0]?.[1]).toBe('Käfer- Teil 1.zip');
    expect(save.mock.calls[0]?.[0]).toBeInstanceOf(Blob);
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    el.remove();
  });

  it('shows a message and downloads nothing when the files cannot be loaded', async () => {
    const { el, fixture } = await mount({
      ...source,
      text: () => Promise.reject(new Error('offline')),
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    exportButton(el).click();
    await vi.waitFor(() =>
      expect(el.querySelector('[role="alert"]')?.textContent).toContain(t('editor.exportFailed')),
    );
    await fixture.whenStable();
    expect(save).not.toHaveBeenCalled();
    el.remove();
  });

  it('exports only once on a quick double click and shows the busy state', async () => {
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const { el, fixture } = await mount({
      ...source,
      text: () => gate.then(() => 'void 0;'),
    });
    const button = exportButton(el);
    button.click();
    button.click();
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    expect(save).not.toHaveBeenCalled();
    release();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    await fixture.whenStable();
    expect(save).toHaveBeenCalledTimes(1);
    expect(exportButton(el).disabled).toBe(false);
    el.remove();
  });

  it('forgets the export error when the project changes', async () => {
    const { el, fixture } = await mount({
      ...source,
      text: () => Promise.reject(new Error('offline')),
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    exportButton(el).click();
    await vi.waitFor(() => expect(el.querySelector('[role="alert"]')).not.toBeNull());
    TestBed.inject(Store).change((p) => renameLevel(p, 0, 'Neu'));
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    el.remove();
  });

  it('keeps undo and redo as labelled icon buttons', async () => {
    const { el } = await mount(source);
    for (const key of ['editor.undo', 'editor.redo'] as const) {
      const b = el.querySelector(`.tools button[aria-label="${t(key)}"]`);
      expect(b?.getAttribute('title')).toBe(t(key));
      expect(b?.textContent?.trim()).toBe('');
    }
    el.remove();
  });
});

describe('Shell without working browser storage', () => {
  const confirm = vi.fn<(message: string) => boolean>();
  const save = vi.fn<(blob: Blob, name: string) => void>();
  const failing: StorageBackend = {
    all: () => Promise.reject(new Error('no IndexedDB')),
    get: () => Promise.reject(new Error('no IndexedDB')),
    put: () => Promise.reject(new Error('no IndexedDB')),
    delete: () => Promise.reject(new Error('no IndexedDB')),
  };
  const readBlob = (blob: Blob): Promise<string> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(blob);
    });
  const buttonOf = (el: HTMLElement, text: string): HTMLButtonElement | undefined =>
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
  const mount = async (): Promise<{ el: HTMLElement; store: Store }> => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        { provide: STORAGE_BACKEND, useValue: failing },
        { provide: CONFIRM, useValue: confirm },
        { provide: DOWNLOADER, useValue: { save } },
      ],
    });
    const store = TestBed.inject(Store);
    store.open(setTitle(createDemoProject(), 'Mein: Spiel'), 'proj-test');
    const fixture = TestBed.createComponent(Shell);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await fixture.whenStable();
    await TestBed.inject(Autosave).flush();
    TestBed.tick();
    return { el, store };
  };
  beforeEach(() => {
    confirm.mockReset();
    save.mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  it('offers "Als Datei speichern" only while saving fails, and downloads the open project', async () => {
    const { el, store } = await mount();
    const download = buttonOf(el, t('editor.fileSave'));
    expect(download).toBeDefined();
    download?.click();
    expect(save).toHaveBeenCalledTimes(1);
    const [blob, name] = save.mock.calls[0]!;
    expect(name).toBe(fileNameFor('Mein: Spiel', 'json'));
    const parsed = parseProjectFile(await readBlob(blob));
    expect(parsed.ok && parsed.project).toEqual(store.project());
    el.remove();
  });

  it('has no file button while saving works', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: new MemoryBackend() }],
    });
    TestBed.inject(Store).open(createDemoProject(), 'proj-test');
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    expect(buttonOf(fixture.nativeElement as HTMLElement, t('editor.fileSave'))).toBeUndefined();
  });

  it('asks before "Meine Projekte" and stays in the editor on cancel', async () => {
    const { el, store } = await mount();
    confirm.mockReturnValue(false);
    buttonOf(el, t('editor.myProjects'))?.click();
    await new Promise((r) => setTimeout(r));
    expect(confirm).toHaveBeenCalledWith(t('editor.leaveUnsavedConfirm'));
    expect(store.screen()).toBe('editor');
    el.remove();
  });

  it('leaves for the projects when confirmed', async () => {
    const { el, store } = await mount();
    confirm.mockReturnValue(true);
    buttonOf(el, t('editor.myProjects'))?.click();
    await new Promise((r) => setTimeout(r));
    expect(store.screen()).toBe('start');
    el.remove();
  });

  it('opens a file from the start screen and shows the autosave hint', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: STORAGE_BACKEND, useValue: failing },
        {
          provide: FILE_TEXT,
          useValue: () => Promise.resolve(JSON.stringify(createDemoProject())),
        },
      ],
    });
    const fixture = TestBed.createComponent(App);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await fixture.whenStable();
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File([''], 'spiel.json')],
    });
    input.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    expect(TestBed.inject(Store).screen()).toBe('editor');
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    expect(el.querySelector('.saving[role="alert"]')?.textContent).toContain(
      t('editor.autosaveOff'),
    );
    el.remove();
  });
});
