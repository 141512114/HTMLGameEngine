# HTMLGameEngine

A small engine and editor for simple 2D browser games, in the spirit of the Flash era: draw a level, press play, share the result as a single HTML file.

## Editor

```sh
npm install
npm run start -w editor
```

Then open http://localhost:4200. The editor is in German. Drag blocks (player, platform, coins, enemies, spikes, goal, decoration) onto the stage, paint ground tiles, change an object's settings in the panel on the right, add your own PNG images (single pictures or sheets with frames), manage several levels, undo and redo, and press Play to try the level; Escape brings you back. Projects are saved automatically in the browser, and can be saved and opened as files. "Spiel exportieren" produces a ZIP with one index.html that runs by double-click or on itch.io.

`editor/public/builtin` is a symlink to `engine/assets/builtin`, so the editor and the game share one set of images. Likewise `editor/public/runtime` is a symlink to `engine/dist`, the built game runtime that the export embeds (the editor's `prestart` and `prebuild` scripts build it). On Windows, clone with `git clone -c core.symlinks=true <url>` (or run `git config --global core.symlinks true` once before cloning). Creating symlinks there also needs Developer Mode or administrator rights.

## Online

The editor is published at <https://141512114.github.io/HTMLGameEngine/>. This works once the repository is public and Pages uses "GitHub Actions" as its source.

## Development

```sh
npm install
npm test
npm run dev -w engine
npm run start -w editor
```

Run `npm run check` before every PR (format check, lint, typecheck, tests, demo and editor build); `npm run format` formats the code.

The original 2021 prototype is preserved under the tag `legacy-2021`.
