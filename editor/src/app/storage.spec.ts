import { TestBed } from '@angular/core/testing';
import { createDemoProject, createEmptyProject } from '@hge/engine';
import { MemoryBackend, ProjectStorage, STORAGE_BACKEND, type StorageBackend } from './storage';

describe('ProjectStorage', () => {
  let backend: MemoryBackend;
  let storage: ProjectStorage;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    backend = new MemoryBackend();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: backend }],
    });
    storage = TestBed.inject(ProjectStorage);
  });
  afterEach(() => vi.useRealTimers());

  it('saves a project and loads it back', async () => {
    const project = createDemoProject();
    await storage.save('proj-1', project);
    expect(await storage.load('proj-1')).toEqual(project);
  });

  it('lists title and time of change, newest first', async () => {
    await storage.save('proj-old', createEmptyProject('Alt'));
    vi.setSystemTime(5_000);
    await storage.save('proj-new', createEmptyProject('Neu'));
    expect(await storage.list()).toEqual([
      { id: 'proj-new', title: 'Neu', updatedAt: 5_000 },
      { id: 'proj-old', title: 'Alt', updatedAt: 1_000 },
    ]);
  });

  it('overwrites a project saved again under the same id', async () => {
    await storage.save('proj-1', createEmptyProject('Eins'));
    await storage.save('proj-1', createEmptyProject('Zwei'));
    expect((await storage.list()).map((p) => p.title)).toEqual(['Zwei']);
  });

  it('removes a project', async () => {
    await storage.save('proj-1', createEmptyProject('Eins'));
    await storage.remove('proj-1');
    expect(await storage.list()).toEqual([]);
    expect(await storage.load('proj-1')).toBeNull();
  });

  it('loads a broken entry as null', async () => {
    await backend.put({ id: 'proj-x', title: 'Kaputt', updatedAt: 1, project: { meta: 42 } });
    expect(await storage.load('proj-x')).toBeNull();
  });
});

describe('ProjectStorage without a working backend', () => {
  const failing: StorageBackend = {
    all: () => Promise.reject(new Error('no IndexedDB')),
    get: () => Promise.reject(new Error('no IndexedDB')),
    put: () => Promise.reject(new Error('no IndexedDB')),
    delete: () => Promise.reject(new Error('no IndexedDB')),
  };

  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: failing }],
    }),
  );

  it('lists nothing and reports that it is unavailable', async () => {
    const storage = TestBed.inject(ProjectStorage);
    expect(storage.available()).toBe(true);
    expect(await storage.list()).toEqual([]);
    expect(storage.available()).toBe(false);
  });

  it('loads nothing and rejects saving', async () => {
    const storage = TestBed.inject(ProjectStorage);
    expect(await storage.load('proj-1')).toBeNull();
    await expect(storage.save('proj-1', createEmptyProject('x'))).rejects.toThrow();
  });
});
