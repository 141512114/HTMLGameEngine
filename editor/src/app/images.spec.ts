import { TestBed } from '@angular/core/testing';
import type { AssetRef } from '@hge/engine';
import { Images, LOAD_IMAGES } from './images';
import { moveObject } from './model/doc';
import { Store } from './store';

const image = (dataUrl: string): AssetRef => ({
  id: 'img-1',
  kind: 'image',
  name: 'Held',
  dataUrl,
  frameWidth: 32,
  frameHeight: 32,
  animations: { idle: { frames: [0], fps: 6 } },
});

describe('Images reloads', () => {
  const settle = async (): Promise<void> => {
    TestBed.tick();
    await Promise.resolve();
  };
  const loadImages = vi.fn<typeof import('@hge/engine').loadImages>(() =>
    Promise.resolve(new Map()),
  );
  const projectLoads = (): number =>
    loadImages.mock.calls.filter(([p]) => p.assets.some((a) => a.kind === 'image')).length;

  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [{ provide: LOAD_IMAGES, useValue: loadImages }] }),
  );

  it('reloads when a picture changes behind the same asset id, but not on unrelated edits', async () => {
    const store = TestBed.inject(Store);
    TestBed.inject(Images);
    store.change((p) => ({ ...p, assets: [...p.assets, image('data:image/png;base64,AAAAAAAA')] }));
    await settle();
    const first = projectLoads();
    expect(first).toBeGreaterThan(0);

    const obj = store.project().levels[0]?.objects[0];
    if (!obj) throw new Error('The demo level needs an object');
    store.change((p) => moveObject(p, 0, obj.id, obj.x + 32, obj.y));
    await settle();
    expect(projectLoads()).toBe(first);

    store.change((p) => ({
      ...p,
      assets: p.assets.map((a) => (a.id === 'img-1' ? image('data:image/png;base64,BBBBBBBB') : a)),
    }));
    await settle();
    expect(projectLoads()).toBe(first + 1);
  });
});
