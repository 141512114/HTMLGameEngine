import { TestBed } from '@angular/core/testing';
import { renameLevel } from './model/doc';
import { handleShortcut } from './shortcuts';
import { Store } from './store';

const key = (k: string, init: KeyboardEventInit = {}): KeyboardEvent =>
  new KeyboardEvent('keydown', { key: k, cancelable: true, ...init });

describe('handleShortcut', () => {
  let store: Store;

  beforeEach(() => {
    store = TestBed.inject(Store);
    store.change((p) => renameLevel(p, 0, 'Neu'));
  });

  it('undoes with Ctrl+Z and Cmd+Z', () => {
    expect(handleShortcut(store, key('z', { ctrlKey: true }))).toBe(true);
    expect(store.project().levels[0]?.name).not.toBe('Neu');
    store.redo();
    handleShortcut(store, key('z', { metaKey: true }));
    expect(store.canUndo()).toBe(false);
  });

  it('redoes with Ctrl+Shift+Z but not with Ctrl+Y', () => {
    store.undo();
    expect(handleShortcut(store, key('y', { ctrlKey: true }))).toBe(false);
    expect(handleShortcut(store, key('Z', { ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(store.project().levels[0]?.name).toBe('Neu');
  });

  it('deletes the selected object with Delete and Backspace', () => {
    const [first, second] = store.project().levels[0]?.objects ?? [];
    if (!first || !second) throw new Error('The demo level needs two objects');
    store.select(first.id);
    expect(handleShortcut(store, key('Delete'))).toBe(true);
    store.select(second.id);
    expect(handleShortcut(store, key('Backspace'))).toBe(true);
    const ids = store.project().levels[0]?.objects.map((o) => o.id);
    expect(ids).not.toContain(first.id);
    expect(ids).not.toContain(second.id);
  });

  it('ignores Delete when nothing is selected', () => {
    const before = store.project();
    expect(handleShortcut(store, key('Delete'))).toBe(false);
    expect(store.project()).toBe(before);
  });

  it('ignores keys typed into a text field', () => {
    const input = document.createElement('input');
    document.body.append(input);
    const event = key('z', { ctrlKey: true, bubbles: true });
    input.dispatchEvent(event);
    expect(handleShortcut(store, event)).toBe(false);
    expect(store.project().levels[0]?.name).toBe('Neu');
    input.remove();
  });

  it('does nothing while the game runs', () => {
    const [first] = store.project().levels[0]?.objects ?? [];
    if (!first) throw new Error('The demo level needs an object');
    store.select(first.id);
    store.setPlaying(true);
    expect(handleShortcut(store, key('Delete'))).toBe(false);
    expect(handleShortcut(store, key('z', { ctrlKey: true }))).toBe(false);
    expect(store.project().levels[0]?.objects.map((o) => o.id)).toContain(first.id);
    expect(store.project().levels[0]?.name).toBe('Neu');
  });

  const focusedKey = (el: HTMLElement, k: string, init: KeyboardEventInit = {}): boolean => {
    document.body.append(el);
    const event = key(k, { bubbles: true, ...init });
    el.dispatchEvent(event);
    const used = handleShortcut(store, event);
    el.remove();
    return used;
  };
  const input = (type: string): HTMLInputElement => {
    const el = document.createElement('input');
    el.type = type;
    return el;
  };

  it('still undoes while a checkbox has focus', () => {
    expect(focusedKey(input('checkbox'), 'z', { ctrlKey: true })).toBe(true);
    expect(store.canUndo()).toBe(false);
  });

  it('still deletes while a range slider or select has focus', () => {
    const [first, second] = store.project().levels[0]?.objects ?? [];
    if (!first || !second) throw new Error('The demo level needs two objects');
    store.select(first.id);
    expect(focusedKey(input('range'), 'Delete')).toBe(true);
    store.select(second.id);
    expect(focusedKey(document.createElement('select'), 'Delete')).toBe(true);
    const ids = store.project().levels[0]?.objects.map((o) => o.id);
    expect(ids).not.toContain(first.id);
    expect(ids).not.toContain(second.id);
  });

  it('ignores Backspace and Delete inside the rules panel, but still undoes', () => {
    const [first] = store.project().levels[0]?.objects ?? [];
    if (!first) throw new Error('The demo level needs an object');
    store.select(first.id);
    const panel = document.createElement('app-rules');
    const select = document.createElement('select');
    panel.append(select);
    document.body.append(panel);
    const used = ['Backspace', 'Delete'].map((k) => {
      const event = key(k, { bubbles: true });
      select.dispatchEvent(event);
      return handleShortcut(store, event);
    });
    expect(used).toEqual([false, false]);
    expect(store.project().levels[0]?.objects.map((o) => o.id)).toContain(first.id);
    expect(store.project().levels[0]?.name).toBe('Neu');
    const undo = key('z', { bubbles: true, ctrlKey: true });
    select.dispatchEvent(undo);
    expect(handleShortcut(store, undo)).toBe(true);
    panel.remove();
    expect(store.project().levels[0]?.name).not.toBe('Neu');
  });

  it('does not delete the selection on Backspace in a number input', () => {
    const [first] = store.project().levels[0]?.objects ?? [];
    if (!first) throw new Error('The demo level needs an object');
    store.select(first.id);
    expect(focusedKey(input('number'), 'Backspace')).toBe(false);
    expect(store.project().levels[0]?.objects.map((o) => o.id)).toContain(first.id);
  });

  it('does nothing while a dialog is open', () => {
    const [first] = store.project().levels[0]?.objects ?? [];
    if (!first) throw new Error('The demo level needs an object');
    store.select(first.id);
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    dialog.setAttribute('open', '');
    expect(handleShortcut(store, key('Delete'))).toBe(false);
    expect(handleShortcut(store, key('z', { ctrlKey: true }))).toBe(false);
    expect(store.project().levels[0]?.objects.map((o) => o.id)).toContain(first.id);
    dialog.remove();
  });
});
