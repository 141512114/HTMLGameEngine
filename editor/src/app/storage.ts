import { Injectable, InjectionToken, inject, signal, type Signal } from '@angular/core';
import { loadProject, type ProjectFile } from '@hge/engine';

/** One stored project. `project` is unchecked data until `loadProject` has read it. */
export interface ProjectRecord {
  id: string;
  title: string;
  updatedAt: number;
  project: unknown;
}

export interface ProjectSummary {
  id: string;
  title: string;
  updatedAt: number;
}

/** Raw key-value access. The app uses IndexedDB; tests use `MemoryBackend`. */
export interface StorageBackend {
  all(): Promise<ProjectRecord[]>;
  get(id: string): Promise<ProjectRecord | undefined>;
  put(record: ProjectRecord): Promise<void>;
  delete(id: string): Promise<void>;
}

const DB_NAME = 'hge-editor';
const STORE_NAME = 'projects';
/** How long opening the database may take before the browser counts as not keeping projects. */
const OPEN_TIMEOUT_MS = 3000;

/** IndexedDB behind `StorageBackend`. Every failure, including a missing IndexedDB, rejects. */
export class IndexedDbBackend implements StorageBackend {
  private db: Promise<IDBDatabase> | null = null;

  all(): Promise<ProjectRecord[]> {
    return this.run('readonly', (s) => s.getAll() as IDBRequest<ProjectRecord[]>);
  }

  get(id: string): Promise<ProjectRecord | undefined> {
    return this.run('readonly', (s) => s.get(id) as IDBRequest<ProjectRecord | undefined>);
  }

  async put(record: ProjectRecord): Promise<void> {
    await this.run('readwrite', (s) => s.put(record));
  }

  async delete(id: string): Promise<void> {
    await this.run('readwrite', (s) => s.delete(id));
  }

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise<IDBDatabase>((resolve, reject) => {
      // Throws in the executor (no IndexedDB, blocked by privacy settings) become a rejection.
      const request = indexedDB.open(DB_NAME, 1);
      let timedOut = false;
      // Some browsers never answer (private mode quirks): fail instead of hanging the start screen.
      const timer = setTimeout(() => {
        timedOut = true;
        reject(new Error('IndexedDB open timed out'));
      }, OPEN_TIMEOUT_MS);
      request.onupgradeneeded = () =>
        request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        if (timedOut) {
          db.close(); // too late, nobody waits for it any more
          return;
        }
        // A closed connection (site data cleared, another tab upgrading) is opened anew next time.
        db.onclose = () => this.forget();
        db.onversionchange = () => {
          db.close();
          this.forget();
        };
        resolve(db);
      };
      request.onerror = () => {
        clearTimeout(timer);
        reject(request.error ?? new Error('IndexedDB open failed'));
      };
      // Another tab holds an older version open: fail instead of waiting for it.
      request.onblocked = () => {
        clearTimeout(timer);
        reject(new Error('IndexedDB open blocked'));
      };
    }).catch((error: unknown) => {
      this.db = null; // try again next time
      throw error;
    });
    return this.db;
  }

  private forget(): void {
    this.db = null;
  }

  /** Resolves when the transaction has completed, so a quota error rejects instead of passing. */
  private async run<T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const request = action(tx.objectStore(STORE_NAME));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () =>
        reject(tx.error ?? request.error ?? new Error('IndexedDB transaction failed'));
    });
  }
}

/** Keeps records in a Map; for tests. */
export class MemoryBackend implements StorageBackend {
  private readonly records = new Map<string, ProjectRecord>();

  all(): Promise<ProjectRecord[]> {
    return Promise.resolve([...this.records.values()].map((r) => structuredClone(r)));
  }

  get(id: string): Promise<ProjectRecord | undefined> {
    const record = this.records.get(id);
    return Promise.resolve(record && structuredClone(record));
  }

  put(record: ProjectRecord): Promise<void> {
    this.records.set(record.id, structuredClone(record));
    return Promise.resolve();
  }

  delete(id: string): Promise<void> {
    this.records.delete(id);
    return Promise.resolve();
  }
}

/** Where projects are kept; tests replace it. */
export const STORAGE_BACKEND = new InjectionToken<StorageBackend>('STORAGE_BACKEND', {
  providedIn: 'root',
  factory: () => new IndexedDbBackend(),
});

/** The projects saved in this browser. Never throws into the UI except from `save`. */
@Injectable({ providedIn: 'root' })
export class ProjectStorage {
  private readonly backend = inject(STORAGE_BACKEND);
  private readonly availableState = signal(true);

  /** False once the browser refused to list the saved projects (no IndexedDB). */
  readonly available: Signal<boolean> = this.availableState.asReadonly();

  /** Newest first. Empty when the browser does not keep projects. */
  async list(): Promise<ProjectSummary[]> {
    try {
      const records = await this.backend.all();
      this.availableState.set(true);
      return records
        .map(({ id, title, updatedAt }) => ({ id, title, updatedAt }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    } catch {
      this.availableState.set(false);
      return [];
    }
  }

  /** The checked project, or null when it is missing, broken or cannot be read. */
  async load(id: string): Promise<ProjectFile | null> {
    try {
      const record = await this.backend.get(id);
      return record ? loadProject(record.project) : null;
    } catch {
      return null;
    }
  }

  /** Rejects when the browser cannot store it (no IndexedDB, storage full). */
  save(id: string, project: ProjectFile): Promise<void> {
    return this.backend.put({ id, title: project.meta.title, updatedAt: Date.now(), project });
  }

  remove(id: string): Promise<void> {
    return this.backend.delete(id);
  }
}
