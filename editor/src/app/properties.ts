import { Component } from '@angular/core';
import { TextPipe } from './i18n';

/** Settings of the selected object. Filled in Task 6. */
@Component({
  selector: 'app-properties',
  imports: [TextPipe],
  host: { class: 'panel', role: 'region', 'aria-labelledby': 'properties-title' },
  template: `
    <h2 class="panel__title" id="properties-title">{{ 'editor.properties' | t }}</h2>
    <p class="hint">{{ 'editor.propertiesEmpty' | t }}</p>
  `,
})
export class Properties {}
