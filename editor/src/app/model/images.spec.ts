import { createEmptyProject, loadProject } from '@hge/engine';
import { addImage, uniqueId } from './doc';
import { buildImageAsset, checkImage, frameGrid, IMAGE_FPS } from './images';

const PNG = { type: 'image/png', size: 1000 };
const input = {
  id: 'img-1',
  name: 'Held',
  dataUrl: 'data:image/png;base64,AAAA',
  frameWidth: 32,
  frameHeight: 32,
  idle: [0],
  run: [] as number[],
  jump: [] as number[],
  facesLeft: false,
};

describe('checkImage', () => {
  it('accepts a small png', () => {
    expect(checkImage(PNG, { width: 64, height: 32 })).toEqual({ ok: true });
  });
  it('rejects a jpeg', () => {
    expect(checkImage({ type: 'image/jpeg', size: 1000 }, { width: 8, height: 8 })).toEqual({
      ok: false,
      reason: 'editor.imageNotPng',
    });
  });
  it('rejects more than 1 MB', () => {
    expect(
      checkImage({ type: 'image/png', size: 2 * 1024 * 1024 }, { width: 8, height: 8 }),
    ).toEqual({ ok: false, reason: 'editor.imageTooBig' });
  });
  it('rejects more than 1024 pixels in a direction', () => {
    expect(checkImage(PNG, { width: 2000, height: 10 })).toEqual({
      ok: false,
      reason: 'editor.imageTooLarge',
    });
  });
  it('rejects a file that cannot be read as a picture', () => {
    expect(checkImage(PNG, null)).toEqual({ ok: false, reason: 'editor.imageUnreadable' });
  });
});

describe('frameGrid', () => {
  it('returns null when the frame size does not fit', () => {
    expect(frameGrid(64, 32, 30, 32)).toBeNull();
    expect(frameGrid(64, 32, 0, 32)).toBeNull();
  });
  it('counts columns and rows', () => {
    expect(frameGrid(64, 32, 32, 32)).toEqual({ columns: 2, rows: 1 });
  });
});

describe('buildImageAsset', () => {
  it('falls back to idle, sorts frames and uses the shared tempo', () => {
    const a = buildImageAsset({ ...input, idle: [2, 0] });
    expect(a.animations).toEqual({
      idle: { frames: [0, 2], fps: IMAGE_FPS },
      run: { frames: [0, 2], fps: IMAGE_FPS },
      jump: { frames: [0, 2], fps: IMAGE_FPS },
    });
  });
  it('uses frame 0 when nothing is picked', () => {
    expect(buildImageAsset({ ...input, idle: [] }).animations['idle']?.frames).toEqual([0]);
  });
  it('survives loadProject including facesLeft', () => {
    const asset = buildImageAsset({ ...input, run: [1, 0], facesLeft: true });
    const p = addImage(createEmptyProject('x'), asset);
    const loaded = loadProject(JSON.parse(JSON.stringify(p)));
    expect(loaded.assets.find((x) => x.id === 'img-1')).toEqual(asset);
    expect(asset.facesLeft).toBe(true);
  });
  it('picks the next free id', () => {
    expect(uniqueId('img', ['img-1', 'img-4'])).toBe('img-5');
  });
});
