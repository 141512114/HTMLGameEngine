import { describe, expect, it } from 'vitest';
import { Input, emptyInput } from '../../src/core/input';
import type { KeyBindings } from '../../src/format/types';

const keys: KeyBindings = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
};

function key(target: EventTarget, type: string, code: string, repeat = false) {
  const e = new Event(type, { cancelable: true }) as Event & { code: string; repeat: boolean };
  e.code = code;
  e.repeat = repeat;
  target.dispatchEvent(e);
  return e;
}

describe('Input', () => {
  it('reports pressed/held/released', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    key(t, 'keydown', 'Space');
    let s = input.snapshot();
    expect(s.pressed.has('jump')).toBe(true);
    expect(s.held.has('jump')).toBe(true);
    s = input.snapshot();
    expect(s.pressed.size).toBe(0);
    expect(s.held.has('jump')).toBe(true);
    key(t, 'keyup', 'Space');
    s = input.snapshot();
    expect(s.released.has('jump')).toBe(true);
    expect(s.held.size).toBe(0);
  });

  it('ignores repeats and prevents default for bound keys only', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    expect(key(t, 'keydown', 'Space').defaultPrevented).toBe(true);
    input.snapshot();
    key(t, 'keydown', 'Space', true);
    expect(input.snapshot().pressed.size).toBe(0);
    expect(key(t, 'keydown', 'KeyQ').defaultPrevented).toBe(false);
  });

  it('releases everything on blur', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    key(t, 'keydown', 'ArrowRight');
    input.snapshot();
    t.dispatchEvent(new Event('blur'));
    const s = input.snapshot();
    expect(s.held.size).toBe(0);
    expect(s.released.has('right')).toBe(true);
  });

  it('ignores unbound keys', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    key(t, 'keydown', 'KeyQ');
    const s = input.snapshot();
    expect(s.held.size + s.pressed.size + s.released.size).toBe(0);
  });

  it('press and release between snapshots shows in pressed and released, not held', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    key(t, 'keydown', 'KeyA');
    key(t, 'keyup', 'KeyA');
    const s = input.snapshot();
    expect(s.pressed.has('left')).toBe(true);
    expect(s.released.has('left')).toBe(true);
    expect(s.held.size).toBe(0);
  });

  it('stops listening after dispose and emptyInput is empty', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    input.dispose();
    key(t, 'keydown', 'Space');
    expect(input.snapshot().held.size).toBe(0);
    const e = emptyInput();
    expect(e.held.size + e.pressed.size + e.released.size).toBe(0);
  });

  it('keeps an action held while another bound key is still down', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    key(t, 'keydown', 'ArrowRight');
    key(t, 'keydown', 'KeyD');
    input.snapshot();
    key(t, 'keyup', 'ArrowRight');
    let s = input.snapshot();
    expect(s.held.has('right')).toBe(true);
    expect(s.released.has('right')).toBe(false);
    key(t, 'keyup', 'KeyD');
    s = input.snapshot();
    expect(s.held.has('right')).toBe(false);
    expect(s.released.has('right')).toBe(true);
  });

  it('does not produce a new pressed when a second bound key goes down', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    key(t, 'keydown', 'ArrowRight');
    input.snapshot();
    key(t, 'keydown', 'KeyD');
    const s = input.snapshot();
    expect(s.pressed.size).toBe(0);
    expect(s.held.has('right')).toBe(true);
  });

  it('returns an empty snapshot after dispose', () => {
    const t = new EventTarget();
    const input = new Input(t, keys);
    key(t, 'keydown', 'Space');
    input.dispose();
    const s = input.snapshot();
    expect(s.held.size + s.pressed.size + s.released.size).toBe(0);
  });
});
