import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  output,
  viewChild,
  type OnDestroy,
} from '@angular/core';
import { startGame, t, type GameHandle } from '@hge/engine';
import { TextPipe } from './i18n';
import { resolveFile } from './images';
import { Store } from './store';

/** The engine entry point; tests replace it. */
export const START_GAME = new InjectionToken<typeof startGame>('START_GAME', {
  providedIn: 'root',
  factory: () => startGame,
});

/** Full-window game: runs the real engine on the current project, Escape ends it. */
@Component({
  selector: 'app-play-overlay',
  imports: [TextPipe],
  host: { role: 'dialog', 'aria-modal': 'true', tabindex: '-1', '[attr.aria-label]': 'label' },
  template: `
    <canvas #screen></canvas>
    <p class="hint">{{ 'editor.playExit' | t }}</p>
  `,
  styles: `
    :host {
      outline: none;
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      background: #1c1f2b;
    }
    canvas {
      display: block;
    }
    .hint {
      position: fixed;
      right: var(--space-4);
      bottom: var(--space-3);
      margin: 0;
      padding: var(--space-1) var(--space-3);
      border-radius: var(--radius);
      background: rgb(0 0 0 / 0.55);
      color: var(--paper);
      font-size: var(--text-m);
    }
  `,
})
export class PlayOverlay implements OnDestroy {
  protected readonly label = t('editor.playScreen');
  private readonly store = inject(Store);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly startGame = inject(START_GAME);
  private readonly screen = viewChild.required<ElementRef<HTMLCanvasElement>>('screen');
  /** Emits after the game ended on Escape. */
  readonly closed = output<void>();

  private handle: GameHandle | null = null;
  private destroyed = false;

  constructor() {
    afterNextRender(() => {
      this.host.nativeElement.focus();
      void this.start();
    });
  }

  private async start(): Promise<void> {
    const handle = await this.startGame(this.screen().nativeElement, this.store.project(), {
      resolveFile,
      startLevel: this.store.levelIndex(),
      onExit: () => {
        this.store.setPlaying(false);
        this.closed.emit();
      },
    });
    if (this.destroyed) handle.stop();
    else this.handle = handle;
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.handle?.stop();
  }
}
