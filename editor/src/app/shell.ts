import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { TextPipe } from './i18n';
import { LevelBar } from './level-bar';
import { Library } from './library';
import { PlayOverlay } from './play-overlay';
import { Properties } from './properties';
import { handleShortcut } from './shortcuts';
import { Stage } from './stage';
import { Store } from './store';

/** The editor frame: toolbar on top, library left, stage with level bar centre, properties right. */
@Component({
  selector: 'app-shell',
  imports: [TextPipe, Library, Stage, LevelBar, Properties, PlayOverlay],
  host: { '(document:keydown)': 'onKeydown($event)' },
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly store = inject(Store);
  private readonly playButton = viewChild.required<ElementRef<HTMLButtonElement>>('playButton');

  protected play(): void {
    this.store.setPlaying(true);
  }

  /** The game ended: hand the keyboard back to the button that started it. */
  protected onPlayClosed(): void {
    this.playButton().nativeElement.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (handleShortcut(this.store, event)) event.preventDefault();
  }
}
