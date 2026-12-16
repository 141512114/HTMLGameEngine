import { BLOCK_SPECS } from '../blocks/specs';
import type { InputState } from '../core/input';
import type { ProjectFile } from '../format/types';
import { World, type SoundName } from '../world/world';

export type Screen = 'playing' | 'game-over' | 'won' | 'no-player';

/**
 * Game flow: lives, level progression and end screens.
 * In `game-over` and `won` the world is not stepped; a pressed `jump` restarts
 * from the start level with that level's lives and score 0 (in `won` this is a simple replay).
 */
export class GameSession {
  private _world: World;
  private _screen: Screen = 'playing';
  private _score = 0;
  private _lives: number;
  private _levelIndex: number;
  private levelStartScore = 0;
  private readonly startLevel: number;

  constructor(
    private readonly project: ProjectFile,
    startLevel = 0,
  ) {
    const last = Math.max(0, project.levels.length - 1);
    this._levelIndex = Math.min(Math.max(0, Math.trunc(startLevel) || 0), last);
    this.startLevel = this._levelIndex;
    this._lives = this.fullLives();
    this._world = new World(project, this._levelIndex);
    this.updateScreen();
  }

  get world(): World {
    return this._world;
  }
  get screen(): Screen {
    return this._screen;
  }
  get score(): number {
    return this._score;
  }
  get lives(): number {
    return this._lives;
  }
  get levelIndex(): number {
    return this._levelIndex;
  }

  step(input: InputState): SoundName[] {
    if (this._screen === 'no-player') return [];
    if (this._screen === 'game-over' || this._screen === 'won') {
      if (input.pressed.has('jump')) this.restart();
      return [];
    }
    const sounds: SoundName[] = [];
    let lost = false;
    let complete = false;
    for (const ev of this._world.step(input)) {
      if (ev.kind === 'coin') this._score += ev.points;
      else if (ev.kind === 'sound') sounds.push(ev.name);
      else if (ev.kind === 'life-lost') lost = true;
      else if (ev.kind === 'level-complete') complete = true;
    }
    if (lost) {
      this._lives -= 1;
      this._score = this.levelStartScore;
      if (this._lives > 0) this.loadLevel(this._levelIndex);
      else this._screen = 'game-over';
    } else if (complete) {
      this.levelStartScore = this._score;
      if (this._levelIndex + 1 < this.project.levels.length) this.loadLevel(this._levelIndex + 1);
      else this._screen = 'won';
    }
    return sounds;
  }

  private loadLevel(index: number): void {
    this._levelIndex = index;
    this._world = new World(this.project, index);
    this.updateScreen();
  }

  private updateScreen(): void {
    this._screen = this._world.player ? 'playing' : 'no-player';
  }

  private restart(): void {
    this._score = 0;
    this.levelStartScore = 0;
    this._lives = this.fullLives();
    this.loadLevel(this.startLevel);
  }

  private fullLives(): number {
    const player = this.project.levels[this.startLevel]?.objects.find((o) => o.type === 'player');
    const lives = player?.props['lives'];
    return typeof lives === 'number'
      ? lives
      : Number(BLOCK_SPECS.player.props.find((p) => p.key === 'lives')?.default);
  }
}
