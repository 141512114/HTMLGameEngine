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
  let loaded;
  let images;
  try {
    loaded = loadProject(project);
    images = await loadImages(loaded, opts.resolveFile);
  } catch (err) {
    console.error(err);
    showError(
      canvas,
      err instanceof ProjectError ? [t('game.loadFailed'), err.message] : [t('game.loadFailed')],
    );
    return { stop() {} };
  }

  const session = new GameSession(loaded, opts.startLevel);
  const { width, height } = loaded.settings;
  const renderer = createCanvas2dRenderer(canvas, width, height);
  const input = new Input(window, loaded.settings.keys);
  const audio = new AudioPlayer(opts.resolveFile);
  const loop = new FixedLoop(() => {
    for (const sound of session.step(input.snapshot())) audio.play(sound);
  });

  let raf = 0;
  let last = performance.now();
  let stopped = false;
  const frame = (now: number): void => {
    if (stopped) return;
    loop.advance((now - last) / 1000);
    last = now;
    drawSession(renderer, session, images, now / 1000);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      input.dispose();
      audio.stop();
    },
  };
}
