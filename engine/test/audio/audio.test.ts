import { describe, expect, it } from 'vitest';
import { dataUrlToArrayBuffer } from '../../src/audio/audio';

describe('dataUrlToArrayBuffer', () => {
  it('decodes a base64 data URL', () => {
    const buf = dataUrlToArrayBuffer('data:audio/wav;base64,AAEC/w==');
    expect([...new Uint8Array(buf!)]).toEqual([0, 1, 2, 255]);
  });

  it('returns null for non-data URLs', () => {
    expect(dataUrlToArrayBuffer('assets/jump.wav')).toBeNull();
  });
});
