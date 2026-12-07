import { loadImages } from '../assets/images';
import { Input } from '../core/input';
import { FixedLoop } from '../core/loop';
import { loadProject, ProjectError } from '../format/load';
import { t } from '../i18n/de';
import { AudioPlayer } from '../audio/audio';
import { createCanvas2dRenderer } from '../render/canvas2d';
import { drawSession } from '../render/draw';
import { GameSession } from './session';

export interface StartOptions {
  resolveFile: (file: string) => string;
  startLevel?: number;
  /** Called once when Escape is pressed; the game stops itself. Without it Escape does nothing. */
  onExit?: () => void;
}

export interface GameHandle {
  stop(): void;
}

function showError(canvas: HTMLCanvasElement, lines: string[]): void {
  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#26262e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) =>
    ctx.fillText(line, canvas.width / 2, canvas.height / 2 + (i - (lines.length - 1) / 2) * 24),
  );
}

export async function startGame(
  canvas: HTMLCanvasElement,
  project: unknown,
  opts: StartOptions,
): Promise<GameHandle> {
  let input: Input | null = null;
  let audio: AudioPlayer | null = null;
  let raf = 0;
  let stopped = false;
  let exited = false;
  const unlock = (): void => {
    audio?.unlock();
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('pointerdown', unlock);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.code !== 'Escape' || exited || !opts.onExit) return;
    exited = true;
    stop();
    opts.onExit();
  };
  /** Releases everything the running game holds, but keeps Escape alive (e.g. on the error screen). */
  const release = (): void => {
    stopped = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('pointerdown', unlock);
    input?.dispose();
    audio?.stop();
  };
  const stop = (): void => {
    window.removeEventListener('keydown', onKey);
    release();
  };
  const fail = (err: unknown): void => {
    console.error(err);
    release();
    showError(
      canvas,
      err instanceof ProjectError ? [t('game.loadFailed'), err.message] : [t('game.loadFailed')],
    );
  };

  if (opts.onExit) window.addEventListener('keydown', onKey);

  try {
    const loaded = loadProject(project);
    const images = await loadImages(loaded, opts.resolveFile);
    if (stopped) return { stop };
    const session = new GameSession(loaded, opts.startLevel);
    const { width, height } = loaded.settings;
    const renderer = createCanvas2dRenderer(canvas, width, height);
    const gameInput = new Input(window, loaded.settings.keys);
    input = gameInput;
    const gameAudio = new AudioPlayer(opts.resolveFile);
    audio = gameAudio;
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', unlock);
    const loop = new FixedLoop(() => {
      for (const sound of session.step(gameInput.snapshot())) gameAudio.play(sound);
    });

    let last = performance.now();
    const frame = (now: number): void => {
      if (stopped) return;
      try {
        loop.advance((now - last) / 1000);
        last = now;
        drawSession(renderer, session, images, now / 1000);
        raf = requestAnimationFrame(frame);
      } catch (err) {
        fail(err);
      }
    };
    raf = requestAnimationFrame(frame);
  } catch (err) {
    fail(err);
  }

  return { stop };
}
