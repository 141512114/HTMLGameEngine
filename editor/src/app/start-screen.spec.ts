import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { createDemoProject, createEmptyProject, t, type ProjectFile } from '@hge/engine';
import { Autosave } from './autosave';
import { formatDateTime } from './i18n';
import { DOWNLOADER } from './downloader';
import { fileNameFor } from './model/project-file';
import { CONFIRM, FILE_TEXT, StartScreen } from './start-screen';
import { MemoryBackend, ProjectStorage, STORAGE_BACKEND, type StorageBackend } from './storage';
import { Store } from './store';

describe('StartScreen', () => {
  const confirm = vi.fn<(message: string) => boolean>();
  const save = vi.fn<(blob: Blob, name: string) => void>();
  /** Stands in for file.text(): the "file" is just its text. */
  const fileText = vi.fn<(file: File) => Promise<string>>();
  let storage: ProjectStorage;

  const setup = (backend: StorageBackend = new MemoryBackend()): void => {
    TestBed.configureTestingModule({
      providers: [
        { provide: STORAGE_BACKEND, useValue: backend },
        { provide: CONFIRM, useValue: confirm },
        { provide: DOWNLOADER, useValue: { save } },
        { provide: FILE_TEXT, useValue: fileText },
      ],
    });
    storage = TestBed.inject(ProjectStorage);
  };
  let fixture: ComponentFixture<StartScreen>;
  /** Lets the storage promises resolve and renders the result. */
  const settle = async (): Promise<void> => {
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
  };
  const mount = async (): Promise<HTMLElement> => {
    fixture = TestBed.createComponent(StartScreen);
    await settle();
    return fixture.nativeElement as HTMLElement;
  };
  const rows = (el: HTMLElement): HTMLElement[] => [...el.querySelectorAll<HTMLElement>('.row')];
  const button = (root: HTMLElement, text: string): HTMLButtonElement => {
    const found = [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
    if (!found) throw new Error(`No button "${text}"`);
    return found;
  };

  beforeEach(() => {
    confirm.mockReset();
    save.mockReset();
    fileText.mockReset();
  });
  /** jsdom's Blob has no text(). */
  const readBlob = (blob: Blob): Promise<string> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(blob);
    });
  /** Chooses a file in the hidden file input. */
  const choose = (el: HTMLElement, text: Promise<string> | string): void => {
    fileText.mockReturnValue(Promise.resolve(text));
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File([''], 'spiel.json')],
    });
    input.dispatchEvent(new Event('change'));
  };
  afterEach(() => vi.useRealTimers());

  it('lists the saved projects with their time of change, newest first', async () => {
    setup();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 1, 9, 30));
    await storage.save('proj-a', createEmptyProject('Älteres'));
    vi.setSystemTime(new Date(2026, 11, 8, 14, 3));
    await storage.save('proj-b', createEmptyProject('Neueres'));

    const el = await mount();
    const list = rows(el);
    expect(list.map((r) => r.querySelector('.name')?.textContent?.trim())).toEqual([
      'Neueres',
      'Älteres',
    ]);
    expect(list[0]?.textContent).toContain(formatDateTime(new Date(2026, 11, 8, 14, 3).getTime()));
  });

  it('opens a saved project under its id and shows the editor', async () => {
    setup();
    const project = createDemoProject();
    await storage.save('proj-a', project);
    const store = TestBed.inject(Store);
    const open = vi.spyOn(store, 'open');

    const el = await mount();
    button(rows(el)[0]!, t('editor.projectOpen')).click();
    await settle();
    expect(open).toHaveBeenCalledWith(project, 'proj-a');
    expect(store.screen()).toBe('editor');
  });

  it('marks a stored project as saved so opening it is not a change', async () => {
    setup();
    await storage.save('proj-a', createDemoProject());
    const markSaved = vi.spyOn(TestBed.inject(Autosave), 'markSaved');
    const el = await mount();
    button(rows(el)[0]!, t('editor.projectOpen')).click();
    await settle();
    expect(markSaved).toHaveBeenCalledWith('proj-a', TestBed.inject(Store).project());
  });

  it('says so when a saved project cannot be opened', async () => {
    const backend = new MemoryBackend();
    await backend.put({ id: 'proj-x', title: 'Kaputt', updatedAt: 1, project: { meta: 1 } });
    setup(backend);
    const el = await mount();
    button(rows(el)[0]!, t('editor.projectOpen')).click();
    await settle();
    expect(TestBed.inject(Store).screen()).toBe('start');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(t('editor.projectBroken'));
  });

  it('deletes a project only after confirmation', async () => {
    setup();
    await storage.save('proj-a', createEmptyProject('Weg damit'));
    const el = await mount();

    confirm.mockReturnValue(false);
    button(rows(el)[0]!, t('editor.delete')).click();
    await settle();
    expect(confirm).toHaveBeenCalledWith(t('editor.projectDeleteConfirm', { title: 'Weg damit' }));
    expect(rows(el)).toHaveLength(1);

    confirm.mockReturnValue(true);
    button(rows(el)[0]!, t('editor.delete')).click();
    await settle();
    expect(rows(el)).toHaveLength(0);
    expect(await storage.list()).toEqual([]);
  });

  it('moves the focus back to the heading after a project was deleted', async () => {
    setup();
    await storage.save('proj-a', createEmptyProject('Weg damit'));
    fixture = TestBed.createComponent(StartScreen);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await settle();
    confirm.mockReturnValue(true);
    const del = button(rows(el)[0]!, t('editor.delete'));
    del.focus();
    del.click();
    await settle();
    expect(rows(el)).toHaveLength(0);
    expect(document.activeElement).toBe(el.querySelector('h2'));
    el.remove();
  });

  it('starts a new empty project and the example under new ids', async () => {
    setup();
    const store = TestBed.inject(Store);
    const el = await mount();

    button(el, t('editor.newProject')).click();
    const first = store.projectId();
    expect(first).toMatch(/^proj-\d+-/);
    expect(store.project()).toEqual(createEmptyProject(t('project.untitled')));
    expect(store.screen()).toBe('editor');

    store.showStart();
    button(el, t('editor.openDemo')).click();
    expect(store.projectId()).toMatch(/^proj-\d+-/);
    expect(store.projectId()).not.toBe(first);
    expect(store.project()).toEqual(createDemoProject());
  });

  it('greets an empty overview and highlights the example', async () => {
    setup();
    const el = await mount();
    expect(el.querySelector('.empty')?.textContent).toContain(t('editor.projectsEmpty'));
    expect(button(el, t('editor.openDemo')).classList).toContain('button--primary');
    expect(button(el, t('editor.newProject')).classList).not.toContain('button--primary');
  });

  it('says that nothing is saved without browser storage, and still starts projects', async () => {
    const failing: StorageBackend = {
      all: () => Promise.reject(new Error('no IndexedDB')),
      get: () => Promise.reject(new Error('no IndexedDB')),
      put: () => Promise.reject(new Error('no IndexedDB')),
      delete: () => Promise.reject(new Error('no IndexedDB')),
    };
    setup(failing);
    const el = await mount();
    expect(el.textContent).toContain(t('editor.storageOff'));
    button(el, t('editor.openDemo')).click();
    expect(TestBed.inject(Store).screen()).toBe('editor');
  });

  it('ignores a slow open once another project was started', async () => {
    setup();
    await storage.save('proj-a', createDemoProject());
    let finish: (p: ProjectFile | null) => void = () => undefined;
    vi.spyOn(storage, 'load').mockReturnValue(new Promise((r) => (finish = r)));
    const store = TestBed.inject(Store);
    const el = await mount();

    button(rows(el)[0]!, t('editor.projectOpen')).click();
    button(el, t('editor.newProject')).click();
    const id = store.projectId();
    finish(createDemoProject());
    await settle();
    expect(store.projectId()).toBe(id);
    expect(store.project()).toEqual(createEmptyProject(t('project.untitled')));
  });

  it('clears the broken notice when the list is loaded again', async () => {
    const backend = new MemoryBackend();
    await backend.put({ id: 'proj-x', title: 'Kaputt', updatedAt: 1, project: { meta: 1 } });
    setup(backend);
    confirm.mockReturnValue(true);
    const el = await mount();
    button(rows(el)[0]!, t('editor.projectOpen')).click();
    await settle();
    expect(el.querySelector('[role="alert"]')).not.toBeNull();

    button(rows(el)[0]!, t('editor.delete')).click();
    await settle();
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('opens a project file under a new id, saves it and shows the editor', async () => {
    setup();
    const store = TestBed.inject(Store);
    const el = await mount();
    const demo = createDemoProject();
    choose(el, JSON.stringify(demo));
    await settle();
    expect(store.screen()).toBe('editor');
    expect(store.project()).toEqual(demo);
    expect(store.projectId()).toMatch(/^proj-\d+-/);
    expect(el.querySelector('input[type="file"]')?.getAttribute('accept')).toContain('.json');
  });

  it.each([
    ['nicht json', 'editor.fileNotJson'],
    ['{"a":1}', 'project.invalid'],
    [JSON.stringify({ ...createEmptyProject('X'), formatVersion: 99 }), 'project.tooNew'],
  ] as const)(
    'keeps everything as it is when a file is no usable project (%s)',
    async (text, key) => {
      setup();
      await storage.save('proj-a', createEmptyProject('Bleibt'));
      const store = TestBed.inject(Store);
      const open = vi.spyOn(store, 'open');
      const el = await mount();
      choose(el, text);
      await settle();
      expect(open).not.toHaveBeenCalled();
      expect(store.screen()).toBe('start');
      expect(rows(el)).toHaveLength(1);
      expect(await storage.list()).toHaveLength(1);
      expect(el.querySelector('[role="alert"]')?.textContent).toContain(t(key));
    },
  );

  it('says so when a file cannot be read', async () => {
    setup();
    const el = await mount();
    fileText.mockReturnValue(Promise.reject(new Error('read')));
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { configurable: true, value: [new File([''], 'a')] });
    input.dispatchEvent(new Event('change'));
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(t('editor.fileUnreadable'));
  });

  it('ignores a slow file read once another project was started', async () => {
    setup();
    const store = TestBed.inject(Store);
    const el = await mount();
    let finish: (text: string) => void = () => undefined;
    choose(el, new Promise<string>((r) => (finish = r)));
    button(el, t('editor.newProject')).click();
    const id = store.projectId();
    finish(JSON.stringify(createDemoProject()));
    await settle();
    expect(store.projectId()).toBe(id);
    expect(store.project()).toEqual(createEmptyProject(t('project.untitled')));
  });

  it('downloads a stored project as a .json file named after its title', async () => {
    setup();
    const project = createEmptyProject('Mein Spiel: Teil 1');
    await storage.save('proj-a', project);
    const el = await mount();
    button(rows(el)[0]!, t('editor.fileSave')).click();
    await settle();
    expect(save).toHaveBeenCalledTimes(1);
    const [blob, name] = save.mock.calls[0]!;
    expect(name).toBe(fileNameFor('Mein Spiel: Teil 1', 'json'));
    expect(JSON.parse(await readBlob(blob))).toEqual(project);
  });

  it('says so when a project cannot be saved as a file', async () => {
    const backend = new MemoryBackend();
    await backend.put({ id: 'proj-x', title: 'Kaputt', updatedAt: 1, project: { meta: 1 } });
    setup(backend);
    const el = await mount();
    button(rows(el)[0]!, t('editor.fileSave')).click();
    await settle();
    expect(save).not.toHaveBeenCalled();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(t('editor.fileSaveFailed'));
  });

  it('moves the focus to its heading', async () => {
    setup();
    fixture = TestBed.createComponent(StartScreen);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    await settle();
    expect(document.activeElement).toBe(el.querySelector('h2'));
    el.remove();
  });
});
