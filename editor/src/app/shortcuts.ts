import { deleteObject } from './model/doc';
import type { Store } from './store';

function isTextInput(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/**
 * Editor keyboard shortcuts. Returns true when the key was used, so the caller can
 * prevent the browser default. Inactive while the game runs or a text field has focus.
 */
export function handleShortcut(store: Store, event: KeyboardEvent): boolean {
  if (store.playing() || isTextInput(event.target)) return false;

  const mod = event.ctrlKey || event.metaKey;
  if (mod && !event.altKey && event.key.toLowerCase() === 'z') {
    if (event.shiftKey) store.redo();
    else store.undo();
    return true;
  }

  if (!mod && (event.key === 'Delete' || event.key === 'Backspace')) {
    const id = store.selection();
    if (id === null) return false;
    const level = store.levelIndex();
    store.change((p) => deleteObject(p, level, id));
    return true;
  }

  return false;
}
