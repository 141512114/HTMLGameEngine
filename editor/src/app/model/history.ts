import type { ProjectFile } from '@hge/engine';

export const HISTORY_LIMIT = 100;

/** Undo/redo over whole project states. One `push` = one undo step. */
export class History {
  private past: ProjectFile[] = [];
  private future: ProjectFile[] = [];
  private present: ProjectFile;

  constructor(initial: ProjectFile) {
    this.present = initial;
  }

  get current(): ProjectFile {
    return this.present;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  push(next: ProjectFile): void {
    this.past.push(this.present);
    if (this.past.length > HISTORY_LIMIT) this.past.shift();
    this.present = next;
    this.future = [];
  }

  undo(): boolean {
    const prev = this.past.pop();
    if (!prev) return false;
    this.future.push(this.present);
    this.present = prev;
    return true;
  }

  redo(): boolean {
    const next = this.future.pop();
    if (!next) return false;
    this.past.push(this.present);
    this.present = next;
    return true;
  }
}
