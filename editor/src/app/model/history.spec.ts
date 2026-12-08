import { createEmptyProject, type ProjectFile } from '@hge/engine';
import { History, HISTORY_LIMIT } from './history';

const state = (title: string): ProjectFile => createEmptyProject(title);

describe('History', () => {
  it('undoes and redoes', () => {
    const h = new History(state('a'));
    h.push(state('b'));
    expect(h.canUndo).toBe(true);
    expect(h.undo()).toBe(true);
    expect(h.current.meta.title).toBe('a');
    expect(h.canRedo).toBe(true);
    expect(h.redo()).toBe(true);
    expect(h.current.meta.title).toBe('b');
  });

  it('returns false when there is nothing to do', () => {
    const h = new History(state('a'));
    expect(h.undo()).toBe(false);
    expect(h.redo()).toBe(false);
  });

  it('drops the redo stack on push', () => {
    const h = new History(state('a'));
    h.push(state('b'));
    h.undo();
    h.push(state('c'));
    expect(h.canRedo).toBe(false);
    expect(h.current.meta.title).toBe('c');
  });

  it('keeps at most HISTORY_LIMIT past states', () => {
    const h = new History(state('0'));
    for (let i = 1; i <= HISTORY_LIMIT + 5; i++) h.push(state(String(i)));
    let undone = 0;
    while (h.undo()) undone++;
    expect(undone).toBe(HISTORY_LIMIT);
    expect(h.current.meta.title).toBe('5');
  });
});
