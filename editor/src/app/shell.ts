import { afterNextRender, Component, ElementRef, inject, Injector, viewChild } from '@angular/core';
import { TextPipe } from './i18n';
import { LevelBar } from './level-bar';
import { Library } from './library';
import { PlayOverlay } from './play-overlay';
import { Properties } from './properties';
import { handleShortcut } from './shortcuts';
import { Stage } from './stage';
import { Store } from './store';

/** The editor frame: toolbar on top, library left, stage with level bar centre, properties right. */
@Component({
  selector: 'app-shell',
  imports: [TextPipe, Library, Stage, LevelBar, Properties, PlayOverlay],
  host: {
    '(document:keydown)': 'onKeydown($event)',
    '(document:dragover)': 'onFileDrag($event)',
    '(document:drop)': 'onFileDrag($event)',
    '(window:beforeunload)': 'onBeforeUnload($event)',
  },
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly store = inject(Store);
  private readonly injector = inject(Injector);
  private readonly playButton = viewChild.required<ElementRef<HTMLButtonElement>>('playButton');

  protected play(): void {
    this.store.setPlaying(true);
  }

  /** The game ended: hand the keyboard back to the Play button once the inert lock is gone. */
  protected onPlayClosed(): void {
    afterNextRender(() => this.playButton().nativeElement.focus(), { injector: this.injector });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (handleShortcut(this.store, event)) event.preventDefault();
  }

  /** A dropped file would make the browser open it and drop the in-memory project. */
  protected onFileDrag(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
  }

  /** Interim data-loss guard until autosave exists: ask before leaving with unsaved edits. */
  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (!this.store.canUndo()) return;
    event.preventDefault();
    event.returnValue = '';
  }
}
