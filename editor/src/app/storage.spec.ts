import { TestBed } from '@angular/core/testing';
import { createDemoProject, createEmptyProject } from '@hge/engine';
import {
  IndexedDbBackend,
  MemoryBackend,
  ProjectStorage,
  STORAGE_BACKEND,
  type StorageBackend,
} from './storage';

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

describe('ProjectStorage on IndexedDB', () => {
  interface FakeRequest {
    result?: unknown;
    error?: unknown;
    onsuccess?: () => void;
    onerror?: () => void;
    onblocked?: () => void;
    onupgradeneeded?: () => void;
  }
  interface FakeDb {
    onclose: (() => void) | null;
    onversionchange: (() => void) | null;
    close: () => void;
    transaction: () => unknown;
  }
  let opened: FakeRequest[];

  const fakeDb = (): FakeDb => ({
    onclose: null,
    onversionchange: null,
    close: vi.fn(),
    transaction: () => {
      const request = { result: [] };
      const tx: { oncomplete?: () => void; objectStore: () => unknown } = {
        objectStore: () => ({ getAll: () => request }),
      };
      setTimeout(() => tx.oncomplete?.());
      return tx;
    },
  });
  /** Lets the open request succeed with `db`. */
  const succeed = (request: FakeRequest | undefined, db: FakeDb): void => {
    if (!request) throw new Error('indexedDB.open was not called');
    request.result = db;
    request.onsuccess?.();
  };

  beforeEach(() => {
    opened = [];
    vi.stubGlobal('indexedDB', {
      open: () => {
        const request: FakeRequest = {};
        opened.push(request);
        return request;
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('gives up instead of waiting when opening the database is blocked', async () => {
    const storage = TestBed.inject(ProjectStorage);
    const list = storage.list();
    opened[0]?.onblocked?.();
    expect(await list).toEqual([]);
    expect(storage.available()).toBe(false);
  });

  it('opens the database again after the connection was closed', async () => {
    const storage = TestBed.inject(ProjectStorage);
    const db = fakeDb();
    const first = storage.list();
    succeed(opened[0], db);
    expect(await first).toEqual([]);
    expect(opened).toHaveLength(1);

    db.onclose?.();
    const second = storage.list();
    expect(opened).toHaveLength(2);
    succeed(opened[1], fakeDb());
    expect(await second).toEqual([]);
  });

  it('closes the connection on a version change and opens it again later', async () => {
    const storage = TestBed.inject(ProjectStorage);
    const db = fakeDb();
    const first = storage.list();
    succeed(opened[0], db);
    await first;

    db.onversionchange?.();
    expect(db.close).toHaveBeenCalled();
    const second = storage.list();
    expect(opened).toHaveLength(2);
    succeed(opened[1], fakeDb());
    await second;
  });
});

describe('IndexedDbBackend that never answers', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('gives up after a few seconds, so the list ends up empty and unavailable', async () => {
    // An open request that never fires success, error or blocked.
    const open = vi.fn(() => ({}));
    vi.stubGlobal('indexedDB', { open });
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: new IndexedDbBackend() }],
    });
    const storage = TestBed.inject(ProjectStorage);

    const list = storage.list();
    await vi.advanceTimersByTimeAsync(2_999);
    expect(storage.available()).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(await list).toEqual([]);
    expect(storage.available()).toBe(false);

    // The next call tries to open again instead of waiting on the dead request.
    void storage.list();
    expect(open).toHaveBeenCalledTimes(2);
  });
});
