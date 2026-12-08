import { Component, computed, inject, InjectionToken, signal, type OnInit } from '@angular/core';
import { createDemoProject, createEmptyProject, t } from '@hge/engine';
import { formatDateTime, TextPipe } from './i18n';
import { newProjectId } from './model/doc';
import { ProjectStorage, type ProjectSummary } from './storage';
import { Store } from './store';

/** Asks a yes/no question before something final; tests replace it. */
export const CONFIRM = new InjectionToken<(message: string) => boolean>('CONFIRM', {
  providedIn: 'root',
  factory: () => (message) => window.confirm(message),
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
  private readonly confirm = inject(CONFIRM);

  /** Null while the list is loading. */
  protected readonly projects = signal<ProjectSummary[] | null>(null);
  protected readonly empty = computed(() => this.projects()?.length === 0);
  protected readonly broken = signal(false);
  protected readonly formatDateTime = formatDateTime;

  ngOnInit(): void {
    void this.refresh();
  }

  protected newProject(): void {
    this.store.open(createEmptyProject(t('project.untitled')), newProjectId());
  }

  protected openDemo(): void {
    this.store.open(createDemoProject(), newProjectId());
  }

  protected async open(summary: ProjectSummary): Promise<void> {
    const project = await this.storage.load(summary.id);
    if (!project) {
      this.broken.set(true);
      return;
    }
    this.store.open(project, summary.id);
  }

  protected async remove(summary: ProjectSummary): Promise<void> {
    if (!this.confirm(t('editor.projectDeleteConfirm', { title: summary.title }))) return;
    // A failed delete shows up as the project still being listed.
    await this.storage.remove(summary.id).catch(() => undefined);
    await this.refresh();
  }

  private async refresh(): Promise<void> {
    this.projects.set(await this.storage.list());
  }
}
