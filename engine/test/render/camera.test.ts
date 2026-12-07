import { describe, expect, it } from 'vitest';
import { computeCamera } from '../../src/render/camera';

const target = (x: number, y: number) => ({ x, y, w: 10, h: 10 });

describe('computeCamera', () => {
  it('centers on the target', () => {
    expect(computeCamera(target(495, 295), 100, 60, 1000, 600)).toEqual({ x: 450, y: 270 });
  });
  it('clamps to level bounds', () => {
    expect(computeCamera(target(0, 0), 100, 60, 1000, 600)).toEqual({ x: 0, y: 0 });
    expect(computeCamera(target(990, 590), 100, 60, 1000, 600)).toEqual({ x: 900, y: 540 });
  });
  it('returns 0 for a level smaller than the view', () => {
    expect(computeCamera(target(50, 50), 100, 60, 80, 40)).toEqual({ x: 0, y: 0 });
  });
});
