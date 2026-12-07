import { BLOCK_SPECS } from '../blocks/specs';
import type { InputState } from '../core/input';
import type { ProjectFile } from '../format/types';
import { World, type SoundName } from '../world/world';

export type Screen = 'playing' | 'game-over' | 'won' | 'no-player';

/**
 * Game flow: lives, level progression and end screens.
 * In `game-over` and `won` the world is not stepped; a pressed `jump` restarts
 * from level 0 with full lives and score 0 (in `won` this is a simple replay).
 */
export class GameSession {
  world: World;
  screen: Screen = 'playing';
  score = 0;
  lives: number;
  levelIndex: number;
  private levelStartScore = 0;

  constructor(
    private readonly project: ProjectFile,
    startLevel = 0,
  ) {
    const last = Math.max(0, project.levels.length - 1);
    this.levelIndex = Math.min(Math.max(0, Math.trunc(startLevel) || 0), last);
    this.lives = this.fullLives();
    this.world = new World(project, this.levelIndex);
    this.updateScreen();
  }

  step(input: InputState): SoundName[] {
    if (this.screen === 'no-player') return [];
    if (this.screen === 'game-over' || this.screen === 'won') {
      if (input.pressed.has('jump')) this.restart();
      return [];
    }
    const sounds: SoundName[] = [];
    let lost = false;
    let complete = false;
    for (const ev of this.world.step(input)) {
      if (ev.kind === 'coin') this.score += ev.points;
      else if (ev.kind === 'sound') sounds.push(ev.name);
      else if (ev.kind === 'life-lost') lost = true;
      else complete = true;
    }
    if (lost) {
      this.lives -= 1;
      this.score = this.levelStartScore;
      if (this.lives > 0) this.loadLevel(this.levelIndex);
      else this.screen = 'game-over';
    } else if (complete) {
      this.levelStartScore = this.score;
      if (this.levelIndex + 1 < this.project.levels.length) this.loadLevel(this.levelIndex + 1);
      else this.screen = 'won';
    }
    return sounds;
  }

  private loadLevel(index: number): void {
    this.levelIndex = index;
    this.world = new World(this.project, index);
    this.updateScreen();
  }

  private updateScreen(): void {
    this.screen = this.world.player ? 'playing' : 'no-player';
  }

  private restart(): void {
    this.score = 0;
    this.levelStartScore = 0;
    this.lives = this.fullLives();
    this.loadLevel(0);
  }

  private fullLives(): number {
    const player = this.project.levels[0]?.objects.find((o) => o.type === 'player');
    const lives = player?.props['lives'];
    return typeof lives === 'number'
      ? lives
      : Number(BLOCK_SPECS.player.props.find((p) => p.key === 'lives')?.default);
  }
}
