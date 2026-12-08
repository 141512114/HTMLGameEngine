import { TestBed } from '@angular/core/testing';
import { ImageDialog } from './image-dialog';
import { ImageReader } from './image-reader';
import { Store } from './store';

describe('ImageDialog', () => {
  let store: Store;
  let el: HTMLElement;
  let fixture: ReturnType<typeof TestBed.createComponent<ImageDialog>>;
  let dims = { width: 32, height: 32 };
  let fail = false;

  const save = (): HTMLButtonElement => el.querySelector('.button--primary') as HTMLButtonElement;
  const choose = async (file: File): Promise<void> => {
    const input = el.querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    dims = { width: 32, height: 32 };
    fail = false;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ImageReader,
          useValue: {
            read: () =>
              fail
                ? Promise.reject(new Error('corrupt'))
                : Promise.resolve({ dataUrl: 'data:image/png;base64,AAAA', ...dims }),
          },
        },
      ],
    });
    store = TestBed.inject(Store);
    fixture = TestBed.createComponent(ImageDialog);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.open();
    await fixture.whenStable();
  });

  it('starts with Save disabled', () => {
    expect(save().disabled).toBe(true);
  });

  it('explains a file that is no png, keeps Save disabled and the project unchanged', async () => {
    const before = store.project();
    await choose(new File(['x'], 'a.jpg', { type: 'image/jpeg' }));
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('kein PNG');
    expect(save().disabled).toBe(true);
    expect(store.project()).toBe(before);
  });

  it('explains a frame size that does not fit', async () => {
    dims = { width: 64, height: 32 };
    await choose(new File(['x'], 'a.png', { type: 'image/png' }));
    (el.querySelectorAll('input[name="kind"]')[1] as HTMLInputElement).click();
    await fixture.whenStable();
    const width = el.querySelector<HTMLInputElement>('#image-frame-width') as HTMLInputElement;
    width.value = '30';
    width.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('passt nicht');
    expect(save().disabled).toBe(true);
  });

  it('adds a valid single image to the project', async () => {
    const before = store.project().assets.length;
    await choose(new File(['x'], 'held.png', { type: 'image/png' }));
    expect(save().disabled).toBe(false);
    save().click();
    await fixture.whenStable();
    const assets = store.project().assets;
    expect(assets.length).toBe(before + 1);
    const added = assets.at(-1);
    expect(added).toMatchObject({ id: 'img-1', kind: 'image', name: 'held', frameWidth: 32 });
  });

  it('picks frames for a sequence by click and marks them', async () => {
    dims = { width: 64, height: 32 };
    await choose(new File(['x'], 'a.png', { type: 'image/png' }));
    (el.querySelectorAll('input[name="kind"]')[1] as HTMLInputElement).click();
    await fixture.whenStable();
    (el.querySelectorAll('input[name="pose"]')[1] as HTMLInputElement).click();
    await fixture.whenStable();
    (el.querySelectorAll('.cell')[1] as HTMLElement).click();
    await fixture.whenStable();
    save().click();
    await fixture.whenStable();
    const added = store.project().assets.at(-1);
    expect(added?.kind === 'image' && added.animations['run']?.frames).toEqual([1]);
  });

  it('explains a corrupt png without touching the project', async () => {
    fail = true;
    const before = store.project();
    await choose(new File(['x'], 'a.png', { type: 'image/png' }));
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('lässt sich nicht öffnen');
    expect(save().disabled).toBe(true);
    expect(store.project()).toBe(before);
  });

  it('resets everything and the file field when opened again after cancel', async () => {
    await choose(new File(['x'], 'held.png', { type: 'image/png' }));
    const input = el.querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement;
    const writes: string[] = [];
    Object.defineProperty(input, 'value', { set: (v: string) => writes.push(v), get: () => '' });
    (el.querySelector('.actions .button') as HTMLButtonElement).click();
    fixture.componentInstance.open();
    await fixture.whenStable();
    expect(writes).toContain('');
    expect(el.querySelector('#image-name')).toBeNull();
    expect(save().disabled).toBe(true);
    await choose(new File(['x'], 'held.png', { type: 'image/png' }));
    expect(save().disabled).toBe(false);
  });

  it('drops picked frames when the frame size changes', async () => {
    dims = { width: 64, height: 32 };
    await choose(new File(['x'], 'a.png', { type: 'image/png' }));
    (el.querySelectorAll('input[name="kind"]')[1] as HTMLInputElement).click();
    await fixture.whenStable();
    (el.querySelectorAll('.cell')[1] as HTMLElement).click();
    const width = el.querySelector<HTMLInputElement>('#image-frame-width') as HTMLInputElement;
    width.value = '64';
    width.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    save().click();
    await fixture.whenStable();
    const added = store.project().assets.at(-1);
    expect(added?.kind === 'image' && added.animations['idle']?.frames).toEqual([0]);
  });
});
