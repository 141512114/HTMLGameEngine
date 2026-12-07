import type { ProjectFile } from '../format/types';

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON for an inline script block: `<` becomes `<`, so `</script>` and `<!--` cannot occur. */
const jsonForScript = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c');

export function buildStandaloneHtml(o: {
  title: string;
  runtimeJs: string;
  project: ProjectFile;
  files: Record<string, string>;
}): string {
  const runtime = o.runtimeJs.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(o.title)}</title>
<style>
html, body { margin: 0; height: 100%; background: #1c1c22; overflow: hidden; }
body { display: flex; align-items: center; justify-content: center; }
canvas { display: block; image-rendering: pixelated; }
</style>
</head>
<body>
<canvas id="game"></canvas>
<script type="application/json" id="game-data">${jsonForScript(o.project)}</script>
<script type="application/json" id="game-files">${jsonForScript(o.files)}</script>
<script>${runtime}</script>
</body>
</html>
`;
}
