import { Component, computed, inject } from '@angular/core';
import { t } from '@hge/engine';
import { Store } from './store';

/** Level tabs under the stage. Adding, renaming and sorting arrive in Task 6. */
@Component({
  selector: 'app-level-bar',
  host: { role: 'region', '[attr.aria-label]': 'label' },
  template: `<span class="current">{{ levelName() }}</span>`,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      min-height: var(--target);
      padding: 0 var(--space-2);
    }
    .current {
      font-weight: 700;
    }
  `,
})
export class LevelBar {
  private readonly store = inject(Store);
  protected readonly label = t('editor.levels');
  protected readonly levelName = computed(
    () => this.store.project().levels[this.store.levelIndex()]?.name ?? '',
  );
}
