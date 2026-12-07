import { describe, expect, it } from 'vitest';
import { BUILTIN_ASSETS } from '../../src/assets/manifest';
import { isMirrored } from '../../src/render/draw';

describe('sprite direction', () => {
  it('mirrors right-facing art when the entity looks left', () => {
    expect(isMirrored(-1, false)).toBe(true);
    expect(isMirrored(1, false)).toBe(false);
  });

  it('mirrors left-facing art when the entity looks right', () => {
    expect(isMirrored(1, true)).toBe(true);
    expect(isMirrored(-1, true)).toBe(false);
  });

  it('marks the Kenney characters as facing left', () => {
    expect(BUILTIN_ASSETS['player']?.facesLeft).toBe(true);
    expect(BUILTIN_ASSETS['enemy-slime']?.facesLeft).toBe(true);
  });
});
