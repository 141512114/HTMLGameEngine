import type { KeyBindings } from '../format/types';

export type Action = 'left' | 'right' | 'jump';

export interface InputState {
  held: ReadonlySet<Action>;
  pressed: ReadonlySet<Action>;
  released: ReadonlySet<Action>;
}

export function emptyInput(): InputState {
  return { held: new Set(), pressed: new Set(), released: new Set() };
}

interface KeyLike {
  code: string;
  repeat?: boolean;
  preventDefault(): void;
}

const ACTIONS: Action[] = ['left', 'right', 'jump'];

export class Input {
  private readonly held = new Set<Action>();
  private pressed = new Set<Action>();
  private released = new Set<Action>();

  constructor(
    private readonly target: EventTarget,
    private readonly keys: KeyBindings,
  ) {
    target.addEventListener('keydown', this.onDown);
    target.addEventListener('keyup', this.onUp);
    target.addEventListener('blur', this.onBlur);
  }

  /** Returns the current state and clears pressed/released. */
  snapshot(): InputState {
    const state: InputState = {
      held: new Set(this.held),
      pressed: this.pressed,
      released: this.released,
    };
    this.pressed = new Set();
    this.released = new Set();
    return state;
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onDown);
    this.target.removeEventListener('keyup', this.onUp);
    this.target.removeEventListener('blur', this.onBlur);
    this.held.clear();
  }

  private actionFor(code: string): Action | undefined {
    return ACTIONS.find((a) => this.keys[a].includes(code));
  }

  private readonly onDown = (e: Event): void => {
    const ev = e as unknown as KeyLike;
    const action = this.actionFor(ev.code);
    if (!action) return;
    ev.preventDefault();
    if (ev.repeat || this.held.has(action)) return;
    this.held.add(action);
    this.pressed.add(action);
  };

  private readonly onUp = (e: Event): void => {
    const ev = e as unknown as KeyLike;
    const action = this.actionFor(ev.code);
    if (!action) return;
    ev.preventDefault();
    if (!this.held.delete(action)) return;
    this.released.add(action);
  };

  private readonly onBlur = (): void => {
    for (const a of this.held) this.released.add(a);
    this.held.clear();
  };
}
