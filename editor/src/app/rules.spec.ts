import { TestBed } from '@angular/core/testing';
import { placeObject } from './model/doc';
import { Rules } from './rules';
import { Store } from './store';

function setup() {
  const store = TestBed.inject(Store);
  const fixture = TestBed.createComponent(Rules);
  const el = fixture.nativeElement as HTMLElement;
  const rules = () => store.project().levels[store.levelIndex()]!.rules;
  const q = <T extends HTMLElement>(sel: string) => el.querySelector<T>(sel);
  const pick = async (sel: string, value: string) => {
    const s = q<HTMLSelectElement>(sel)!;
    s.value = value;
    s.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  };
  // Renders first, so the buttons exist.
  const button = (label: string) =>
    [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label,
    );
  const add = async () => {
    await fixture.whenStable();
    button('+ Regel')!.click();
    await fixture.whenStable();
  };
  return { add, store, fixture, el, rules, q, pick, button };
}

describe('Rules', () => {
  it('shows the hint and adds a rule', async () => {
    const { add, fixture, el, rules } = setup();
    await fixture.whenStable();
    expect(el.textContent).toContain('verschwindet die Tür');
    await add();
    expect(rules()).toHaveLength(1);
    expect(el.querySelectorAll('.rule')).toHaveLength(1);
    expect(el.textContent).not.toContain('verschwindet die Tür');
  });

  it('title names the current level', async () => {
    const { store, fixture, el } = setup();
    await fixture.whenStable();
    expect(el.querySelector('h2')?.textContent).toContain(
      store.project().levels[store.levelIndex()]!.name,
    );
  });

  it('switching to touch shows an object field listing coins, goal and deco', async () => {
    const { add, pick, q } = setup();
    await add();
    expect(q('[data-field="when-object"]')).toBeNull();
    await pick('[data-field="when"]', 'touch');
    const names = [...q<HTMLSelectElement>('[data-field="when-object"]')!.options].map((o) =>
      o.textContent?.trim(),
    );
    expect(names[0]).toBe('Objekt wählen');
    expect(names).toContain('Münze 1');
    expect(names).toContain('Ziel 1');
    expect(names.some((n) => n?.startsWith('Deko'))).toBe(true);
    expect(names.some((n) => n?.startsWith('Gegner'))).toBe(false);
  });

  it('choosing hide shows the object before the action', async () => {
    const { add, pick, q } = setup();
    await add(); // a new rule already hides
    await pick('[data-field="then"]', 'add-life');
    expect(q('[data-field="then-object"]')).toBeNull();
    await pick('[data-field="then"]', 'show');
    const obj = q('[data-field="then-object"]')!;
    const action = q('[data-field="then"]')!;
    expect(obj.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('amount 500 is shown as 100', async () => {
    const { add, fixture, pick, q } = setup();
    await add();
    await pick('[data-field="then"]', 'add-points');
    const amount = q<HTMLInputElement>('[data-field="amount"]')!;
    expect(amount.value).toBe('10');
    amount.value = '500';
    amount.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(amount.value).toBe('100');
  });

  it('delete removes the row', async () => {
    const { add, fixture, el, rules, button } = setup();
    await add();
    button('Regel löschen')!.click();
    await fixture.whenStable();
    expect(rules()).toHaveLength(0);
    expect(el.querySelectorAll('.rule')).toHaveLength(0);
  });

  it('undo restores a deleted rule', async () => {
    const { add, store, fixture, el, rules, button } = setup();
    await add();
    button('Regel löschen')!.click();
    store.undo();
    await fixture.whenStable();
    expect(rules()).toHaveLength(1);
    expect(el.querySelectorAll('.rule')).toHaveLength(1);
  });

  it('marks a rule without object', async () => {
    const { add, el, q } = setup();
    await add();
    const row = q('.rule')!;
    expect(row.classList).toContain('rule--problem');
    const hint = el.querySelector('#' + row.getAttribute('aria-describedby'));
    expect(hint?.textContent).toContain('Wähle ein Objekt.');
  });

  it('shows the placeholder for an object that does not fit the purpose', async () => {
    const { store, fixture, q } = setup();
    const placed = placeObject(store.project(), store.levelIndex(), 'platform', 0, 0);
    store.change(() => ({
      ...placed.project,
      levels: placed.project.levels.map((l, i) =>
        i === store.levelIndex()
          ? {
              ...l,
              rules: [
                {
                  id: 'rule-1',
                  when: { kind: 'touch' as const, object: placed.id },
                  then: { kind: 'add-life' as const },
                },
              ],
            }
          : l,
      ),
    }));
    await fixture.whenStable();
    const select = q<HTMLSelectElement>('[data-field="when-object"]')!;
    expect(select.selectedOptions[0]?.disabled).toBe(true);
    expect(q('.rule')!.classList).toContain('rule--problem');
  });
});
