import { Component } from '@angular/core';
import { TextPipe } from './i18n';

/** The building blocks to drag onto the stage. Filled in Task 5. */
@Component({
  selector: 'app-library',
  imports: [TextPipe],
  host: { class: 'panel', role: 'region', 'aria-labelledby': 'library-title' },
  template: `<h2 class="panel__title" id="library-title">{{ 'editor.library' | t }}</h2>`,
})
export class Library {}
