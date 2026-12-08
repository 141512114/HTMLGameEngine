# HTMLGameEngine

A small engine and editor for simple 2D browser games, in the spirit of the Flash era: draw a level, press play, share the result as a single HTML file.

## Editor

```sh
npm install
npm run start -w editor
```

Then open http://localhost:4200. The editor is in German. Drag blocks (player, platform, coins, enemies, spikes, goal, decoration) onto the stage, paint ground tiles, change an object's settings in the panel on the right, add your own PNG images (single pictures or sheets with frames), manage several levels, undo and redo, and press Play to try the level; Escape brings you back. Saving, export and publishing come in a later step, so for now the project lives only in memory and a reload starts over.

`editor/public/builtin` is a symlink to `engine/assets/builtin`, so the editor and the game share one set of images. On Windows, enable `git config core.symlinks true` before cloning (and allow symlinks for your user).

## Development

```sh
npm install
npm test
npm run dev -w engine
npm run start -w editor
```

Run `npm run check` before every PR (format check, lint, typecheck, tests, demo and editor build); `npm run format` formats the code.

The original 2021 prototype is preserved under the tag `legacy-2021`.
