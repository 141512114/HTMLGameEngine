import { BLOCK_SPECS } from '../blocks/specs';
import type { InputState } from '../core/input';
import type { ProjectFile } from '../format/types';
import { World, type GameEvent, type SoundName } from '../world/world';

const TEXT_STEPS = 180;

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
  private pending: SoundName[] = [];
  private lifeRules = new Set<string>();
  private _text: string | null = null;
  private textLeft = 0;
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
    this.begin();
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
  /** Rule text, shown for TEXT_STEPS steps; null once expired. */
  get text(): string | null {
    return this.textLeft > 0 ? this._text : null;
  }

  step(input: InputState): SoundName[] {
    if (this._screen === 'no-player') return [];
    if (this._screen === 'game-over' || this._screen === 'won') {
      // Sounds of a run that ended at level start still play once.
      const sounds = this.pending;
      this.pending = [];
      if (input.pressed.has('jump')) this.restart();
      return sounds;
    }
    if (this.textLeft > 0) this.textLeft -= 1;
    const sounds = this.pending;
    this.pending = [];
    sounds.push(...this.apply(this._world.step(input)));
    return sounds;
  }

  /** Applies world events; handles life loss and level completion. Returns the sounds. */
  private apply(events: GameEvent[]): SoundName[] {
    const sounds: SoundName[] = [];
    let lost = false;
    let complete = false;
    for (const ev of events) {
      if (ev.kind === 'coin') this._score += ev.points;
      else if (ev.kind === 'points') this._score += ev.amount;
      else if (ev.kind === 'life') {
        if (!this.lifeRules.has(ev.rule)) {
          this.lifeRules.add(ev.rule);
          this._lives += 1;
        }
      } else if (ev.kind === 'text') {
        this._text = ev.text;
        this.textLeft = TEXT_STEPS;
      } else if (ev.kind === 'sound') sounds.push(ev.name);
      else if (ev.kind === 'life-lost') lost = true;
      else if (ev.kind === 'level-complete') complete = true;
    }
    // Death wins over completion. A completion from start() recurses at most levels.length times (the last level ends in `won`).
    if (lost) {
      this._lives -= 1;
      this._score = this.levelStartScore;
      if (this._lives > 0) this.loadLevel(this._levelIndex);
      else this._screen = 'game-over';
    } else if (complete) {
      this.levelStartScore = this._score;
      if (this._levelIndex + 1 < this.project.levels.length) {
        this.lifeRules.clear();
        this.loadLevel(this._levelIndex + 1);
      } else this._screen = 'won';
    }
    return sounds;
  }

  private loadLevel(index: number): void {
    this._levelIndex = index;
    this._world = new World(this.project, index);
    this.begin();
  }

  /** Fresh world: clear the text, run the `level-start` rules. */
  private begin(): void {
    this._text = null;
    this.textLeft = 0;
    this.updateScreen();
    if (this._screen === 'playing') this.pending.push(...this.apply(this._world.start()));
  }

  private updateScreen(): void {
    this._screen = this._world.player ? 'playing' : 'no-player';
  }

  private restart(): void {
    this._score = 0;
    this.levelStartScore = 0;
    this._lives = this.fullLives();
    this.lifeRules.clear();
    this.pending = []; // stale sounds of the ended run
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
