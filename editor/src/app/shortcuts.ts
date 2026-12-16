import { deleteObject } from './model/doc';
import type { Store } from './store';

const TEXT_INPUT_TYPES = new Set(['text', 'number', 'search', 'email', 'url', 'password', 'tel']);

/** Only fields where the user types; switches, sliders, radios and selects keep the shortcuts alive. */
function isTextInput(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(target.type))
  );
}

/**
 * Editor keyboard shortcuts. Returns true when the key was used, so the caller can
 * prevent the browser default. Inactive while the game runs, a dialog is open or a text field has focus.
 */
export function handleShortcut(store: Store, event: KeyboardEvent): boolean {
  if (store.playing() || isTextInput(event.target)) return false;
  // In the rules panel Delete has nothing to do with the stage selection; undo still works.
  const deleteKey = event.key === 'Delete' || event.key === 'Backspace';
  if (deleteKey && event.target instanceof Element && event.target.closest('app-rules'))
    return false;
  if (document.querySelector('dialog[open]')) return false;

  const mod = event.ctrlKey || event.metaKey;
  if (mod && !event.altKey && event.key.toLowerCase() === 'z') {
    if (event.shiftKey) store.redo();
    else store.undo();
    return true;
  }

  if (!mod && deleteKey) {
    const id = store.selection();
    if (id === null) return false;
    const level = store.levelIndex();
    store.change((p) => deleteObject(p, level, id));
    return true;
  }

  return false;
}
