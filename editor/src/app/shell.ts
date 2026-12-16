import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  effect,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { t } from '@hge/engine';
import { Autosave } from './autosave';
import { DOWNLOADER } from './downloader';
import { EXPORT_SOURCE, exportGame } from './export';
import { TextPipe } from './i18n';
import { LevelBar } from './level-bar';
import { Library } from './library';
import { setTitle } from './model/doc';
import { fileNameFor } from './model/project-file';
import { PlayOverlay } from './play-overlay';
import { Rules } from './rules';
import { Properties } from './properties';
import { handleShortcut } from './shortcuts';
import { CONFIRM } from './start-screen';
import { Stage } from './stage';
import { Store } from './store';

/** How long "Meine Projekte" waits for the last save before it switches anyway. */
const SWITCH_TIMEOUT_MS = 2000;

/** The editor frame: toolbar on top, library left, stage with level bar centre, properties right. */
@Component({
  selector: 'app-shell',
  imports: [TextPipe, Library, Stage, LevelBar, Rules, Properties, PlayOverlay],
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
  private readonly downloader = inject(DOWNLOADER);
  private readonly confirm = inject(CONFIRM);
  private readonly exportSource = inject(EXPORT_SOURCE);
  protected readonly exportFailed = signal(false);
  protected readonly exporting = signal(false);
  private readonly playButton = viewChild.required<ElementRef<HTMLButtonElement>>('playButton');
  private readonly titleField = viewChild.required<ElementRef<HTMLInputElement>>('titleField');

  constructor() {
    afterNextRender(() => this.titleField().nativeElement.focus());
    // An old export error is not about the project the child is looking at any more.
    effect(() => {
      this.store.project();
      untracked(() => this.exportFailed.set(false));
    });
  }

  /** Saves at once, then shows the project overview, also when the browser storage hangs. */
  protected async showProjects(): Promise<void> {
    // Without a working save the overview has no row for this project: ask before dropping it.
    if (this.autosave.autosaveOff() && !this.confirm(t('editor.leaveUnsavedConfirm'))) return;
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

  /** Downloads the open project as a file; the way out when the browser cannot keep it. */
  protected saveAsFile(): void {
    const project = this.store.project();
    this.downloader.save(
      new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }),
      fileNameFor(project.meta.title, 'json'),
    );
  }

  /** Downloads the game as a ZIP with one `index.html`; says so when the files cannot be loaded. */
  protected async exportGame(): Promise<void> {
    if (this.exporting()) return;
    this.exporting.set(true);
    const project = this.store.project();
    this.exportFailed.set(false);
    try {
      const zip = await exportGame(project, this.exportSource);
      this.downloader.save(zip, fileNameFor(project.meta.title, 'zip'));
    } catch (error) {
      console.error(error);
      this.exportFailed.set(true);
    } finally {
      this.exporting.set(false);
    }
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
