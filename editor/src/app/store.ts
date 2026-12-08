import { computed, Injectable, signal, type Signal } from '@angular/core';
import { createDemoProject, createEmptyProject, t, type ProjectFile } from '@hge/engine';
import { History } from './model/history';

export type Tool = 'select' | 'paint' | 'erase';
export type Zoom = 1 | 2 | 3 | 4;

/** The editor's single source of truth. The project only ever changes through `change`. */
@Injectable({ providedIn: 'root' })
export class Store {
  private readonly history = new History(createDemoProject());
  // History is a plain class; bumping this signal lets computeds re-read it.
  private readonly revision = signal(0);

  private readonly levelState = signal(0);
  private readonly selectionState = signal<string | null>(null);
  private readonly toolState = signal<Tool>('select');
  private readonly paintTileState = signal('grass');
  private readonly zoomState = signal<Zoom>(2);
  private readonly gridState = signal(true);
  private readonly playingState = signal(false);

  readonly project: Signal<ProjectFile> = computed(() => {
    this.revision();
    return this.history.current;
  });
  readonly canUndo: Signal<boolean> = computed(() => {
    this.revision();
    return this.history.canUndo;
  });
  readonly canRedo: Signal<boolean> = computed(() => {
    this.revision();
    return this.history.canRedo;
  });
  readonly levelIndex: Signal<number> = this.levelState.asReadonly();
  readonly selection: Signal<string | null> = this.selectionState.asReadonly();
  readonly tool: Signal<Tool> = this.toolState.asReadonly();
  /** Builtin id of the tile the brush paints. */
  readonly paintTile: Signal<string> = this.paintTileState.asReadonly();
  readonly zoom: Signal<Zoom> = this.zoomState.asReadonly();
  readonly grid: Signal<boolean> = this.gridState.asReadonly();
  readonly playing: Signal<boolean> = this.playingState.asReadonly();

  /** Applies one undoable change. A change that returns the same project adds no undo step. */
  change(f: (p: ProjectFile) => ProjectFile): void {
    const current = this.history.current;
    const next = f(current);
    if (next === current) return;
    this.history.push(next);
    this.afterHistoryMove();
  }

  undo(): void {
    if (this.history.undo()) this.afterHistoryMove();
  }

  redo(): void {
    if (this.history.redo()) this.afterHistoryMove();
  }

  select(id: string | null): void {
    this.selectionState.set(id);
    this.reconcile();
  }

  setTool(tool: Tool): void {
    this.toolState.set(tool);
  }

  /** Picks a tile and switches to the brush. */
  setPaintTile(id: string): void {
    this.paintTileState.set(id);
    this.toolState.set('paint');
  }

  setZoom(zoom: Zoom): void {
    this.zoomState.set(zoom);
  }

  setGrid(on: boolean): void {
    this.gridState.set(on);
  }

  setPlaying(on: boolean): void {
    this.playingState.set(on);
  }

  setLevel(index: number): void {
    if (index === this.levelState()) return;
    this.levelState.set(index);
    this.selectionState.set(null);
    this.reconcile();
  }

  newEmptyProject(): void {
    this.change(() => createEmptyProject(t('project.untitled')));
  }

  private afterHistoryMove(): void {
    this.revision.update((n) => n + 1);
    this.reconcile();
  }

  /** Keeps the level index in range and drops a selection whose object is gone. */
  private reconcile(): void {
    const p = this.history.current;
    const index = Math.min(Math.max(this.levelState(), 0), p.levels.length - 1);
    this.levelState.set(index);
    const id = this.selectionState();
    if (id !== null && !p.levels[index]?.objects.some((o) => o.id === id)) {
      this.selectionState.set(null);
    }
  }
}
