import { describe, expect, it } from 'vitest';
import { FixedLoop, STEP } from '../../src/core/loop';

describe('FixedLoop', () => {
  it('runs one step for 1/60 s', () => {
    let n = 0;
    const loop = new FixedLoop(() => n++);
    expect(loop.advance(STEP)).toBe(1);
    expect(n).toBe(1);
  });

  it('accumulates 144 Hz frames to 60 steps per second', () => {
    let n = 0;
    const loop = new FixedLoop(() => n++);
    let first3 = 0;
    for (let i = 0; i < 144; i++) {
      loop.advance(1 / 144);
      if (i === 2) first3 = n;
    }
    expect(first3).toBeLessThanOrEqual(1);
    expect(Math.abs(n - 60)).toBeLessThanOrEqual(1);
  });

  it('clamps huge frame times', () => {
    let n = 0;
    const loop = new FixedLoop(() => n++);
    expect(loop.advance(5)).toBeLessThanOrEqual(Math.floor(0.25 / STEP));
    expect(n).toBeLessThanOrEqual(15);
    expect(loop.advance(0)).toBe(0);
  });
});
