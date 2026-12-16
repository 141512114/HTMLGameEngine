import { BLOCKS } from '../blocks/registry';
import { emptyInput, type InputState } from '../core/input';
import type { Level, ProjectFile, Settings, SoundName } from '../format/types';
import type { Solid } from './collide';
import type { Entity } from './entity';
import { Tilemap } from './tilemap';

export type { SoundName };
export type GameEvent =
  | { kind: 'coin'; points: number }
  | { kind: 'life-lost' }
  | { kind: 'level-complete' }
  | { kind: 'sound'; name: SoundName };

export class World {
  readonly settings: Settings;
  readonly tilemap: Tilemap;
  readonly level: Level;
  readonly entities: Entity[] = [];
  readonly player: Entity | null = null;
  input: InputState = emptyInput();
  private events: GameEvent[] = [];
  private dead = false;

  constructor(project: ProjectFile, levelIndex: number) {
    const level = project.levels[levelIndex];
    if (!level) throw new Error(`Level ${levelIndex} does not exist`);
    this.level = level;
    this.settings = project.settings;
    this.tilemap = new Tilemap(level, project.settings.tileSize);
    for (const obj of level.objects) {
      const def = BLOCKS[obj.type];
      if (!def) continue; // no behavior yet
      if (obj.type === 'player' && this.player) continue; // only the first player counts
      const entity = def.create(obj, this);
      entity.hidden = obj.props['hidden'] === true;
      this.entities.push(entity);
      if (obj.type === 'player') this.player = entity;
    }
    // The player always updates first.
    if (this.player)
      this.entities.sort((a, b) => Number(b === this.player) - Number(a === this.player));
  }

  /** Entities report game events (coin, sound, ...) through this. */
  emit(event: GameEvent): void {
    this.events.push(event);
  }

  /** The player dies: `life-lost` is reported once per World (the game restarts the level with a new World). */
  die(withHitSound = true): void {
    if (this.dead) return;
    this.dead = true;
    this.emit({ kind: 'life-lost' });
    if (withHitSound) this.emit({ kind: 'sound', name: 'hit' });
  }

  /** Neither removed nor hidden: takes part in collision, updates and touch. */
  isActive(e: Entity): boolean {
    return !e.removed && !e.hidden;
  }

  solids(): Solid[] {
    const out: Solid[] = [];
    for (const e of this.entities) if (e.solid && this.isActive(e)) out.push(e.solid);
    return out;
  }

  step(input: InputState): GameEvent[] {
    this.input = input;
    this.events = [];
    const player = this.player;
    const prevBottom = player ? player.y + player.h : 0;
    const playerActive = player !== null && !this.dead;

    for (const e of this.entities) {
      if (e === player && !playerActive) continue;
      if (this.isActive(e)) e.update(this);
    }

    if (player && playerActive) {
      const stomp = (o: Entity): boolean => player.vy > 0 && prevBottom <= o.y;
      for (const o of this.entities) {
        if (this.dead) break;
        if (o === player || !this.isActive(o) || !o.onPlayerTouch) continue;
        const hit =
          player.x < o.x + o.w &&
          player.x + player.w > o.x &&
          player.y < o.y + o.h &&
          player.y + player.h > o.y;
        if (hit) o.onPlayerTouch(this, player, stomp(o));
      }
    }

    for (let i = this.entities.length - 1; i >= 0; i--) {
      if (this.entities[i]?.removed) this.entities.splice(i, 1);
    }

    if (player && playerActive && player.y > this.tilemap.heightPx) {
      this.die(false);
    }
    return this.events;
  }
}
