import { createDemoProject } from '../examples/demo';
import { startGame } from '../src/game/start';

void startGame(document.getElementById('game') as HTMLCanvasElement, createDemoProject(), {
  resolveFile: (f) => new URL(`../assets/builtin/${f}`, import.meta.url).href,
});
