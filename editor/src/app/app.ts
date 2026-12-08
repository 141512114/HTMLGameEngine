import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { t } from '@hge/engine';
import { Autosave } from './autosave';
import { Shell } from './shell';
import { StartScreen } from './start-screen';
import { Store } from './store';

/** Shows the project overview or the editor; the switch is app state, not a route. */
@Component({
  imports: [Shell, StartScreen],
  selector: 'app-root',
  template: `
    @if (store.screen() === 'editor') {
      <app-shell />
    } @else {
      <app-start-screen />
    }
  `,
})
export class App {
  protected readonly store = inject(Store);

  constructor() {
    // The tab title comes from the central text file like every other visible text.
    inject(Title).setTitle(t('editor.title'));
    inject(Autosave);
  }
}
