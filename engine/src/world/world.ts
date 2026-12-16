import { BLOCKS } from '../blocks/registry';
import { emptyInput, type InputState } from '../core/input';
import type { Level, ProjectFile, Rule, Settings, SoundName } from '../format/types';
import type { Solid } from './collide';
import type { Entity } from './entity';
import { Tilemap } from './tilemap';

export type { SoundName };
export type GameEvent =
  | { kind: 'coin'; points: number }
  | { kind: 'life-lost' }
  | { kind: 'level-complete' }
  | { kind: 'sound'; name: SoundName }
  | { kind: 'points'; amount: number }
  | { kind: 'life'; rule: string }
  | { kind: 'text'; text: string };

export class World {
  readonly settings: Settings;
  readonly tilemap: Tilemap;
  readonly level: Level;
  readonly entities: Entity[] = [];
  readonly player: Entity | null = null;
  input: InputState = emptyInput();
  private events: GameEvent[] = [];
  private dead = false;
  private readonly ids = new Set<string>(); // every entity this World was built with
  private readonly fired = new Set<string>(); // rule ids
  private touched = new Set<string>();
  private coinsCollected = 0;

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
      this.ids.add(entity.id);
      if (obj.type === 'player') this.player = entity;
    }
    // The player always updates first.
    if (this.player)
      this.entities.sort((a, b) => Number(b === this.player) - Number(a === this.player));
  }

  /** Entities report game events (coin, sound, ...) through this. */
  emit(event: GameEvent): void {
    if (event.kind === 'coin') this.coinsCollected++;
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

  /** Runs the `level-start` rules. The session calls it once after `new World`, never the constructor (the editor stage builds Worlds too). */
  start(): GameEvent[] {
    this.events = [];
    this.runRules(() => true, 'level-start');
    return this.events;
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
    this.touched = new Set();

    for (const e of this.entities) {
      if (e === player && !playerActive) continue;
      if (this.isActive(e)) e.update(this);
    }

    if (player && playerActive) {
      const stomp = (o: Entity): boolean => player.vy > 0 && prevBottom <= o.y;
      for (const o of this.entities) {
        if (this.dead) break;
        if (o === player || !this.isActive(o)) continue;
        const hit =
          player.x < o.x + o.w &&
          player.x + player.w > o.x &&
          player.y < o.y + o.h &&
          player.y + player.h > o.y;
        if (!hit) continue;
        this.touched.add(o.id);
        o.onPlayerTouch?.(this, player, stomp(o));
      }
    }

    for (let i = this.entities.length - 1; i >= 0; i--) {
      if (this.entities[i]?.removed) this.entities.splice(i, 1);
    }

    if (player && playerActive && player.y > this.tilemap.heightPx) {
      this.die(false);
    }
    if (!this.dead) {
      const coinsLeft = this.entities.some((e) => e.type === 'coin' && this.isActive(e));
      this.runRules(
        (when) =>
          (when.kind === 'all-coins' && this.coinsCollected >= 1 && !coinsLeft) ||
          (when.kind === 'touch' && this.touched.has(when.object ?? '')),
      );
    }
    return this.events;
  }

  /** Fires every unfired, complete rule whose `when` holds, in list order; stops after `complete-level`. */
  private runRules(holds: (when: Rule['when']) => boolean, only?: 'level-start'): void {
    for (const rule of this.level.rules) {
      if (this.fired.has(rule.id) || !this.isComplete(rule)) continue;
      if (only ? rule.when.kind !== only : rule.when.kind === 'level-start' || !holds(rule.when))
        continue;
      this.fired.add(rule.id);
      const then = rule.then;
      switch (then.kind) {
        case 'hide':
        case 'show': {
          const target = this.entities.find((e) => e.id === then.object);
          if (target && target !== this.player && !target.removed)
            target.hidden = then.kind === 'hide';
          break;
        }
        case 'add-points':
          this.emit({ kind: 'points', amount: then.amount });
          break;
        case 'add-life':
          this.emit({ kind: 'life', rule: rule.id });
          break;
        case 'show-text':
          this.emit({ kind: 'text', text: then.text });
          break;
        case 'play-sound':
          this.emit({ kind: 'sound', name: then.sound });
          break;
        case 'complete-level':
          if (!this.events.some((e) => e.kind === 'level-complete')) {
            this.emit({ kind: 'level-complete' });
            this.emit({ kind: 'sound', name: 'goal' });
          }
          return;
      }
    }
  }

  /** Rules whose objects are missing or not in this level are skipped. */
  private isComplete(rule: Rule): boolean {
    const { when, then } = rule;
    if (when.kind === 'touch' && !(when.object && this.ids.has(when.object))) return false;
    if (
      (then.kind === 'hide' || then.kind === 'show') &&
      !(then.object && this.ids.has(then.object))
    )
      return false;
    return true;
  }
}
