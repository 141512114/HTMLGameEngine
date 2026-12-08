import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { t } from '@hge/engine';
import { Shell } from './shell';

@Component({
  imports: [Shell],
  selector: 'app-root',
  template: `<app-shell />`,
})
export class App {
  constructor() {
    // The tab title comes from the central text file like every other visible text.
    inject(Title).setTitle(t('editor.title'));
  }
}
