import { Component, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { t, type Level } from '@hge/engine';
import { TextPipe } from './i18n';
import { addLevel, canDeleteLevel, deleteLevel, moveLevel, renameLevel } from './model/doc';
import { Store } from './store';

/** Level tabs under the stage: select, rename (double-click), reorder, add, delete. */
@Component({
  selector: 'app-level-bar',
  imports: [TextPipe],
  host: { role: 'region', '[attr.aria-label]': 'label' },
  templateUrl: './level-bar.html',
  styleUrl: './level-bar.css',
})
export class LevelBar {
  protected readonly store = inject(Store);
  protected readonly label = t('editor.levels');
  /** Index of the tab being renamed, or null. */
  protected readonly editing = signal<number | null>(null);
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  constructor() {
    // Focus and select the rename field as soon as it renders.
    effect(() => {
      const input = this.field()?.nativeElement;
      input?.focus();
      input?.select();
    });
  }

  protected readonly noPlayer = t('game.noPlayer');
  private readonly renameHint = t('editor.levelRename');

  /** The game stops at a level without a player, so its tab says so. */
  protected hasPlayer(level: Level): boolean {
    return level.objects.some((o) => o.type === 'player');
  }
  protected tabTitle(level: Level): string {
    return this.hasPlayer(level) ? this.renameHint : `${this.noPlayer} ${this.renameHint}`;
  }

  protected canDelete(): boolean {
    return canDeleteLevel(this.store.project());
  }

  protected startRename(index: number): void {
    this.store.setLevel(index);
    this.editing.set(index);
  }

  protected commit(input: HTMLInputElement): void {
    const index = this.editing();
    if (index === null) return; // already cancelled or committed
    this.editing.set(null);
    this.store.change((p) => renameLevel(p, index, input.value));
  }

  protected cancel(event: Event): void {
    event.stopPropagation();
    this.editing.set(null);
  }

  protected move(delta: -1 | 1): void {
    const from = this.store.levelIndex();
    const to = from + delta;
    if (to < 0 || to >= this.store.project().levels.length) return;
    this.store.change((p) => moveLevel(p, from, to));
    this.store.setLevel(to);
  }

  protected add(): void {
    this.store.change(addLevel);
    this.store.setLevel(this.store.project().levels.length - 1);
  }

  protected remove(): void {
    if (!this.canDelete()) return;
    const index = this.store.levelIndex();
    // The store keeps the index in range, so the next level (or the new last one) is selected.
    this.store.change((p) => deleteLevel(p, index));
  }
}
