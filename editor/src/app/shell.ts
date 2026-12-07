import { Component, inject } from '@angular/core';
import { TextPipe } from './i18n';
import { LevelBar } from './level-bar';
import { Library } from './library';
import { Properties } from './properties';
import { handleShortcut } from './shortcuts';
import { Stage } from './stage';
import { Store } from './store';

/** The editor frame: toolbar on top, library left, stage with level bar centre, properties right. */
@Component({
  selector: 'app-shell',
  imports: [TextPipe, Library, Stage, LevelBar, Properties],
  host: { '(document:keydown)': 'onKeydown($event)' },
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly store = inject(Store);

  protected onKeydown(event: KeyboardEvent): void {
    if (handleShortcut(this.store, event)) event.preventDefault();
  }
}
