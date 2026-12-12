# HTMLGameEngine

Web-Game-Engine mit visuellem Editor im Geist der Flash-Spiele. TypeScript, Canvas 2D, npm-Workspaces `engine/` und `editor/` (Angular).

## Befehle

- Einrichten: `npm install`
- Engine-Demo: `npm run dev -w engine` → http://localhost:5173/dev/index.html
- Editor: `npm start -w editor` (baut vorher die Runtime der Engine) → http://localhost:4200
- Demo als eine Datei: `npm run build:demo -w engine` → `engine/dist/demo.html`
- **Alles prüfen wie im CI:** `npm run check` (Format, Lint, Typen, Tests, Builds). Vor jedem Commit grün.
- **Browser-Tests:** `npm run test:e2e` (Playwright, `e2e/`, Firefox und installiertes Chrome), nicht Teil von `check`, eigener CI-Job. Nach UI-Änderungen grün; einmalig `npx playwright install firefox`.

## Regeln

- Commit-Scopes: `engine`, `editor`.
- Lokale Arbeitsordner (z. B. `.superpowers/`) gehören in die `.gitignore`. Prettier liest `.git/info/exclude` nicht.
- `vi.mock` wirkt im Angular-Test-Builder des Editors nicht. Engine-Funktionen laufen dort über Injection-Tokens, Tests überschreiben die Provider.

## Projektwissen

Specs, Pläne, Entscheidungen und bekannte Fallstricke liegen im Obsidian-Vault unter `Entwicklung/Projekte/HTMLGameEngine/`, nicht in diesem Repo. Beim Sitzungsstart lädt ein Hook den aktuellen Stand und die globalen Git-Regeln (Branches, Commits).
