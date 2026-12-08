import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  InjectionToken,
  signal,
  viewChild,
  type OnInit,
} from '@angular/core';
import { createDemoProject, createEmptyProject, t, type TextKey } from '@hge/engine';
import { Autosave } from './autosave';
import { DOWNLOADER } from './downloader';
import { formatDateTime, TextPipe } from './i18n';
import { newProjectId } from './model/doc';
import { fileNameFor, parseProjectFile } from './model/project-file';
import { ProjectStorage, type ProjectSummary } from './storage';
import { Store } from './store';

/** Asks a yes/no question before something final; tests replace it. */
export const CONFIRM = new InjectionToken<(message: string) => boolean>('CONFIRM', {
  providedIn: 'root',
  factory: () => (message) => window.confirm(message),
});

/** Reads a chosen file as text; tests replace it. */
export const FILE_TEXT = new InjectionToken<(file: File) => Promise<string>>('FILE_TEXT', {
  providedIn: 'root',
  factory: () => (file) => file.text(),
});

/** The project overview the editor starts on: open, delete or start a project. */
@Component({
  selector: 'app-start-screen',
  imports: [TextPipe],
  templateUrl: './start-screen.html',
  styleUrl: './start-screen.css',
})
export class StartScreen implements OnInit {
  private readonly store = inject(Store);
  protected readonly storage = inject(ProjectStorage);
  private readonly injector = inject(Injector);
  private readonly autosave = inject(Autosave);
  private readonly confirm = inject(CONFIRM);
  private readonly downloader = inject(DOWNLOADER);
  private readonly fileText = inject(FILE_TEXT);

  /** Null while the list is loading. */
  protected readonly projects = signal<ProjectSummary[] | null>(null);
  protected readonly empty = computed(() => this.projects()?.length === 0);
  /** The reason the last open or save did not work, shown above the list. */
  protected readonly notice = signal<TextKey | null>(null);
  protected readonly formatDateTime = formatDateTime;
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  /** Bumped by every action, so a slow open does not replace a project started after it. */
  private action = 0;

  constructor() {
    afterNextRender(() => this.heading().nativeElement.focus());
  }

  ngOnInit(): void {
    void this.refresh();
  }

  protected newProject(): void {
    this.action++;
    this.store.open(createEmptyProject(t('project.untitled')), newProjectId());
  }

  protected openDemo(): void {
    this.action++;
    this.store.open(createDemoProject(), newProjectId());
  }

  protected async open(summary: ProjectSummary): Promise<void> {
    const action = ++this.action;
    this.notice.set(null);
    const project = await this.storage.load(summary.id);
    if (action !== this.action) return;
    if (!project) {
      this.notice.set('editor.projectBroken');
      return;
    }
    // It is stored as it is; only real edits save it again.
    this.autosave.markSaved(summary.id, project);
    this.store.open(project, summary.id);
  }

  /** Opens the chosen project file as a new project. A bad file changes nothing but the notice. */
  protected async openFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = ''; // choosing the same file again must fire again
    if (!file) return;
    const action = ++this.action;
    this.notice.set(null);
    let text: string;
    try {
      text = await this.fileText(file);
    } catch {
      if (action === this.action) this.notice.set('editor.fileUnreadable');
      return;
    }
    if (action !== this.action) return;
    const parsed = parseProjectFile(text);
    if (!parsed.ok) {
      this.notice.set(parsed.reason);
      return;
    }
    // Autosave stores it, since the id is new.
    this.store.open(parsed.project, newProjectId());
  }

  protected async saveFile(summary: ProjectSummary): Promise<void> {
    this.notice.set(null);
    const project = await this.storage.load(summary.id);
    if (!project) {
      this.notice.set('editor.fileSaveFailed');
      return;
    }
    const json = JSON.stringify(project, null, 2);
    this.downloader.save(
      new Blob([json], { type: 'application/json' }),
      fileNameFor(project.meta.title, 'json'),
    );
  }

  protected async remove(summary: ProjectSummary): Promise<void> {
    if (!this.confirm(t('editor.projectDeleteConfirm', { title: summary.title }))) return;
    // A failed delete shows up as the project still being listed.
    await this.storage.remove(summary.id).catch(() => undefined);
    await this.refresh();
    // The button that had the focus is gone; keep keyboard users at the top of the page.
    afterNextRender(() => this.heading().nativeElement.focus(), { injector: this.injector });
  }

  private async refresh(): Promise<void> {
    this.notice.set(null);
    this.projects.set(await this.storage.list());
  }
}
