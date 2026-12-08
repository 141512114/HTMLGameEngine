import { afterNextRender, Component, ElementRef, inject, Injector, viewChild } from '@angular/core';
import { Autosave } from './autosave';
import { TextPipe } from './i18n';
import { LevelBar } from './level-bar';
import { Library } from './library';
import { setTitle } from './model/doc';
import { PlayOverlay } from './play-overlay';
import { Properties } from './properties';
import { handleShortcut } from './shortcuts';
import { Stage } from './stage';
import { Store } from './store';

/** How long "Meine Projekte" waits for the last save before it switches anyway. */
const SWITCH_TIMEOUT_MS = 2000;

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
  protected readonly autosave = inject(Autosave);
  private readonly injector = inject(Injector);
  private readonly playButton = viewChild.required<ElementRef<HTMLButtonElement>>('playButton');
  private readonly titleField = viewChild.required<ElementRef<HTMLInputElement>>('titleField');

  constructor() {
    afterNextRender(() => this.titleField().nativeElement.focus());
  }

  /** Saves at once, then shows the project overview, also when the browser storage hangs. */
  protected async showProjects(): Promise<void> {
    await Promise.race([
      this.autosave.flush(),
      new Promise((resolve) => setTimeout(resolve, SWITCH_TIMEOUT_MS)),
    ]);
    this.store.showStart();
  }

  /** Commits the title on Enter or blur; an empty title brings the old one back. */
  protected setTitle(field: HTMLInputElement): void {
    this.store.change((p) => setTitle(p, field.value));
    field.value = this.store.project().meta.title;
  }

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

  /** Data-loss guard for when autosave fails: ask before leaving with edits. */
  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (!this.autosave.autosaveOff() || !this.store.canUndo()) return;
    event.preventDefault();
    event.returnValue = '';
  }
}
