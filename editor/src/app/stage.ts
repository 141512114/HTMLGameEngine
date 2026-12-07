import { Component } from '@angular/core';
import { t } from '@hge/engine';

/** The level being edited. Drawing and editing arrive in Task 5. */
@Component({
  selector: 'app-stage',
  host: { role: 'region', '[attr.aria-label]': 'label' },
  template: ``,
  styles: `
    :host {
      display: block;
      min-height: 0;
      border: var(--border);
      border-radius: var(--radius);
      background: var(--sky);
    }
  `,
})
export class Stage {
  protected readonly label = t('editor.stage');
}
