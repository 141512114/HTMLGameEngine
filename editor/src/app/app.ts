import { Component } from '@angular/core';
import { TextPipe } from './i18n';

@Component({
  imports: [TextPipe],
  selector: 'app-root',
  template: `<h1>{{ 'editor.title' | t }}</h1>`,
})
export class App {}
