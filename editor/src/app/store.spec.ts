import { TestBed } from '@angular/core/testing';
import { createDemoProject, createEmptyProject } from '@hge/engine';
import { addLevel, deleteLevel, deleteObject, placeObject, renameLevel } from './model/doc';
import { Store } from './store';

const firstObjectId = (store: Store): string => {
  const id = store.project().levels[store.levelIndex()]?.objects[0]?.id;
  if (!id) throw new Error('The demo level has no objects');
  return id;
};

describe('Store', () => {
  let store: Store;

  beforeEach(() => {
    store = TestBed.inject(Store);
  });

  it('starts with the example game', () => {
    expect(store.project()).toEqual(createDemoProject());
    expect(store.levelIndex()).toBe(0);
    expect(store.selection()).toBeNull();
    expect(store.canUndo()).toBe(false);
    expect(store.canRedo()).toBe(false);
    expect(store.playing()).toBe(false);
  });

  it('opens a project with a fresh history, level 0, no selection and the select tool', () => {
    store.change((p) => addLevel(p));
    store.setLevel(1);
    store.setTool('paint');
    const project = createEmptyProject('Offen');
    store.open(project, 'proj-7');
    expect(store.project()).toBe(project);
    expect(store.projectId()).toBe('proj-7');
    expect(store.levelIndex()).toBe(0);
    expect(store.selection()).toBeNull();
    expect(store.tool()).toBe('select');
    expect(store.canUndo()).toBe(false);
    expect(store.canRedo()).toBe(false);
  });

  it('starts on the start screen and shows the editor once a project is open', () => {
    expect(store.screen()).toBe('start');
    store.open(createEmptyProject('Offen'), 'proj-7');
    expect(store.screen()).toBe('editor');
    store.showStart();
    expect(store.screen()).toBe('start');
  });

  it('changes the project and undoes and redoes the change', () => {
    const before = store.project();
    store.change((p) => renameLevel(p, 0, 'Neu'));
    expect(store.project().levels[0]?.name).toBe('Neu');
    expect(store.canUndo()).toBe(true);

    store.undo();
    expect(store.project()).toBe(before);
    expect(store.canRedo()).toBe(true);

    store.redo();
    expect(store.project().levels[0]?.name).toBe('Neu');
  });

  it('does not add an undo step for a change that changes nothing', () => {
    store.change((p) => p);
    expect(store.canUndo()).toBe(false);
  });

  it('clears the selection when the selected object is deleted', () => {
    const id = firstObjectId(store);
    store.select(id);
    expect(store.selection()).toBe(id);

    store.change((p) => deleteObject(p, 0, id));
    expect(store.selection()).toBeNull();
  });

  it('selects the object again only while it exists after undo', () => {
    const placed = placeObject(store.project(), 0, 'coin', 0, 0);
    store.change(() => placed.project);
    store.select(placed.id);
    store.undo();
    expect(store.selection()).toBeNull();
  });

  it('clamps setLevel into the existing levels', () => {
    const count = store.project().levels.length;
    store.setLevel(99);
    expect(store.levelIndex()).toBe(count - 1);
    store.setLevel(-3);
    expect(store.levelIndex()).toBe(0);
  });

  it('keeps the level index valid when the current level is deleted', () => {
    const last = store.project().levels.length - 1;
    store.setLevel(last);
    store.change((p) => deleteLevel(p, last));
    expect(store.levelIndex()).toBe(last - 1);
  });

  it('keeps the level index valid when undo removes the current level', () => {
    store.change(addLevel);
    store.setLevel(store.project().levels.length - 1);
    store.undo();
    expect(store.levelIndex()).toBe(store.project().levels.length - 1);
  });

  it('clears the selection when the level changes', () => {
    store.select(firstObjectId(store));
    store.setLevel(1);
    expect(store.selection()).toBeNull();
  });

  it('starts an empty project as an undoable step', () => {
    store.select(firstObjectId(store));
    store.newEmptyProject();
    expect(store.project().levels).toHaveLength(1);
    expect(store.project().levels[0]?.objects).toHaveLength(0);
    expect(store.selection()).toBeNull();
    expect(store.levelIndex()).toBe(0);

    store.undo();
    expect(store.project()).toEqual(createDemoProject());
  });

  it('switches the tool', () => {
    expect(store.tool()).toBe('select');
    store.setTool('paint');
    expect(store.tool()).toBe('paint');
  });

  it('switches to the brush when a tile is picked and sets zoom and grid', () => {
    store.setPaintTile('dirt');
    expect(store.paintTile()).toBe('dirt');
    expect(store.tool()).toBe('paint');
    store.setZoom(4);
    expect(store.zoom()).toBe(4);
    store.setGrid(false);
    expect(store.grid()).toBe(false);
  });
});
