import { TestBed } from '@angular/core/testing';
import { LevelBar } from './level-bar';
import { Store } from './store';

describe('LevelBar', () => {
  let store: Store;
  let el: HTMLElement;
  let fixture: ReturnType<typeof TestBed.createComponent<LevelBar>>;

  const names = (): string[] => store.project().levels.map((l) => l.name);
  const tab = (i: number): HTMLElement =>
    el.querySelectorAll<HTMLElement>('[role="tab"]')[i] as HTMLElement;
  const button = (label: string): HTMLButtonElement =>
    el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`) as HTMLButtonElement;

  beforeEach(async () => {
    store = TestBed.inject(Store);
    fixture = TestBed.createComponent(LevelBar);
    el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('marks a level without a player, since the game stops there', async () => {
    expect(tab(0).querySelector('.warn')).toBeNull();
    expect(tab(0).getAttribute('aria-label')).toBeNull();
    button('Neues Level').click();
    await fixture.whenStable();
    const added = tab(names().length - 1);
    expect(added.querySelector('.warn')).not.toBeNull();
    expect(added.getAttribute('aria-label')).toContain('In diesem Level fehlt ein Spieler.');
    expect(added.title).toContain('In diesem Level fehlt ein Spieler.');
  });

  it('selects a level by click', async () => {
    tab(1).click();
    await fixture.whenStable();
    expect(store.levelIndex()).toBe(1);
    expect(tab(1).getAttribute('aria-selected')).toBe('true');
  });

  it('adds a level and switches to it', async () => {
    const before = names().length;
    button('Neues Level').click();
    await fixture.whenStable();
    expect(names().length).toBe(before + 1);
    expect(store.levelIndex()).toBe(before);
  });

  it('disables delete on the last level and deletes otherwise', async () => {
    const del = button('Level löschen');
    expect(del.disabled).toBe(false);
    del.click();
    await fixture.whenStable();
    expect(names().length).toBe(1);
    expect(store.levelIndex()).toBe(0);
    expect(button('Level löschen').disabled).toBe(true);
    store.undo();
    await fixture.whenStable();
    expect(names().length).toBe(2);
  });

  it('renames with Enter and keeps the name on Escape', async () => {
    const original = names()[0];
    tab(0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await fixture.whenStable();
    let input = el.querySelector('input') as HTMLInputElement;
    input.value = 'Anders';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(names()[0]).toBe(original);
    expect(el.querySelector('input')).toBeNull();

    tab(0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await fixture.whenStable();
    input = el.querySelector('input') as HTMLInputElement;
    input.value = 'Anders';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    expect(names()[0]).toBe('Anders');
  });

  it('moves the current level and keeps it selected', async () => {
    const [a, b] = names();
    expect(button('Level nach links schieben').disabled).toBe(true);
    button('Level nach rechts schieben').click();
    await fixture.whenStable();
    expect(names().slice(0, 2)).toEqual([b, a]);
    expect(store.levelIndex()).toBe(1);
    expect(button('Level nach rechts schieben').disabled).toBe(true);
    button('Level nach links schieben').click();
    await fixture.whenStable();
    expect(names().slice(0, 2)).toEqual([a, b]);
    expect(store.levelIndex()).toBe(0);
  });

  it('focuses the rename field when it opens', async () => {
    document.body.appendChild(el);
    tab(0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await fixture.whenStable();
    const input = el.querySelector('input');
    expect(document.activeElement).toBe(input);
    el.remove();
  });

  it('keeps the add button outside the tab list', () => {
    expect(el.querySelector('[role="tablist"] button[aria-label="Neues Level"]')).toBeNull();
    expect(button('Neues Level')).toBeTruthy();
  });
});
