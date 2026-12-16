import { TestBed } from '@angular/core/testing';
import type { PlacedObject } from '@hge/engine';
import { setObjectAsset } from './model/doc';
import { Properties } from './properties';
import { Store } from './store';

function setup() {
  const store = TestBed.inject(Store);
  const fixture = TestBed.createComponent(Properties);
  const el = fixture.nativeElement as HTMLElement;
  const objectOf = (type: PlacedObject['type']): PlacedObject => {
    const o = store.project().levels[store.levelIndex()]?.objects.find((x) => x.type === type);
    if (!o) throw new Error(`The demo level has no ${type}`);
    return o;
  };
  const current = (id: string): PlacedObject | undefined =>
    store.project().levels[store.levelIndex()]?.objects.find((o) => o.id === id);
  const field = <T extends HTMLElement>(label: string): T => {
    const l = [...el.querySelectorAll('label')].find((x) => x.textContent?.trim() === label);
    const input = l?.htmlFor ? el.querySelector<T>(`#${l.htmlFor}`) : null;
    if (!input) throw new Error(`No field labelled ${label}`);
    return input;
  };
  return { store, fixture, el, objectOf, current, field };
}

describe('Properties', () => {
  it('shows a hint while nothing is selected', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    expect(el.textContent).toContain('Klicke auf der Bühne etwas an');
  });

  it('shows the fields of an enemy and writes the switch into the project', async () => {
    const { store, fixture, el, objectOf, current, field } = setup();
    const enemy = objectOf('enemy');
    store.select(enemy.id);
    await fixture.whenStable();

    expect(el.textContent).toContain('Gegner');
    expect(el.textContent).toContain('Tempo');
    expect(el.textContent).toContain('niedrig');
    const turn = field<HTMLInputElement>('Dreht an Kanten um');
    expect(turn.checked).toBe(true);

    turn.checked = false;
    turn.dispatchEvent(new Event('change'));
    expect(current(enemy.id)?.props['turnAtEdges']).toBe(false);
    expect(store.canUndo()).toBe(true);
  });

  it('clamps a number field to its limits', async () => {
    const { store, fixture, objectOf, current, field } = setup();
    const player = objectOf('player');
    store.select(player.id);
    await fixture.whenStable();

    const lives = field<HTMLInputElement>('Leben');
    lives.value = '12';
    lives.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(current(player.id)?.props['lives']).toBe(9);
    expect(lives.value).toBe('9');

    // Already at the limit: the field still shows the clamped value.
    lives.value = '15';
    lives.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(lives.value).toBe('9');
  });

  it('writes the slider and the choice and deletes the object', async () => {
    const { store, fixture, el, objectOf, current, field } = setup();
    const platform = objectOf('platform');
    store.select(platform.id);
    await fixture.whenStable();

    const speed = field<HTMLInputElement>('Tempo');
    speed.value = '3';
    speed.dispatchEvent(new Event('change'));
    expect(current(platform.id)?.props['speed']).toBe(3);

    const move = field<HTMLSelectElement>('Bewegung');
    move.value = 'vertical';
    move.dispatchEvent(new Event('change'));
    expect(current(platform.id)?.props['move']).toBe('vertical');

    const remove = [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Löschen',
    );
    remove?.click();
    expect(current(platform.id)).toBeUndefined();
    expect(store.selection()).toBeNull();
  });

  it('offers Standard again when the object has a picture that is not an own image', async () => {
    const { store, fixture, objectOf, current, field } = setup();
    const coin = objectOf('coin');
    // A builtin picture set by hand in the project file.
    store.change((p) => setObjectAsset(p, store.levelIndex(), coin.id, 'flag'));
    store.select(coin.id);
    await fixture.whenStable();

    const image = field<HTMLSelectElement>('Bild');
    expect(image.selectedOptions[0]?.value).not.toBe('');
    image.value = '';
    image.dispatchEvent(new Event('change'));
    expect(current(coin.id)?.asset).toBeUndefined();
  });
});

describe('Properties heading', () => {
  it('shows the numbered name', async () => {
    const store = TestBed.inject(Store);
    const fixture = TestBed.createComponent(Properties);
    const coins = store
      .project()
      .levels[store.levelIndex()]!.objects.filter((o) => o.type === 'coin');
    store.select(coins[1]!.id);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h3')?.textContent?.trim()).toBe(
      'Münze 2',
    );
  });
});
