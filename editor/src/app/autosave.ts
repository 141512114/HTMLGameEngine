import {
  DestroyRef,
  effect,
  inject,
  Injectable,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import type { ProjectFile } from '@hge/engine';
import { ProjectStorage } from './storage';
import { Store } from './store';

const DEBOUNCE_MS = 800;

/**
 * Saves the open project in the browser: right after it was opened, 800 ms after the last
 * change, and at once when the page is hidden or left. Two tabs on one project: the last save wins.
 */
@Injectable({ providedIn: 'root' })
export class Autosave {
  private readonly store = inject(Store);
  private readonly storage = inject(ProjectStorage);
  private readonly offState = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private savedId: string | null = null;
  private savedProject: ProjectFile | null = null;

  /** True while the last save failed; the editor then says it does not save. */
  readonly autosaveOff: Signal<boolean> = this.offState.asReadonly();

  constructor() {
    effect(() => {
      if (this.store.screen() !== 'editor') return;
      const id = this.store.projectId();
      this.store.project();
      untracked(() => {
        if (id !== this.savedId) void this.flush();
        else this.schedule();
      });
    });

    const onHidden = (): void => {
      if (document.visibilityState === 'hidden') void this.flush();
    };
    const onPageHide = (): void => void this.flush();
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onPageHide);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onPageHide);
    });
  }

  /** Saves now if the open project has unsaved changes. Never rejects. */
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.store.screen() !== 'editor') return;
    const id = this.store.projectId();
    const project = this.store.project();
    if (id === this.savedId && project === this.savedProject) return;
    this.savedId = id;
    this.savedProject = project;
    try {
      await this.storage.save(id, project);
      this.offState.set(false);
    } catch {
      // Not saved: the next flush tries again.
      if (this.savedProject === project) this.savedProject = null;
      this.offState.set(true);
    }
  }

  /** Says this project is already stored as it is, so opening it does not count as a change. */
  markSaved(id: string, project: ProjectFile): void {
    this.savedId = id;
    this.savedProject = project;
  }

  private schedule(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), DEBOUNCE_MS);
  }
}
