import { startGame } from './game/start';

const read = (id: string): unknown =>
  JSON.parse(document.getElementById(id)?.textContent ?? 'null');

const files = read('game-files') as Record<string, string>;
void startGame(document.getElementById('game') as HTMLCanvasElement, read('game-data'), {
  resolveFile: (f) => files[f] ?? f,
});
