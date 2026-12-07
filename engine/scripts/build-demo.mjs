import { readFileSync, writeFileSync } from 'node:fs';
import { buildStandaloneHtml, createDemoProject, usedFiles } from '../dist/engine.js';

const dist = new URL('../dist/', import.meta.url);
const builtin = new URL('../assets/builtin/', import.meta.url);
const MIME = { png: 'image/png', ogg: 'audio/ogg' };

const project = createDemoProject();
const files = {};
for (const f of usedFiles(project)) {
  const mime = MIME[f.split('.').pop()];
  if (!mime) throw new Error(`Unknown file type: ${f}`);
  files[f] = `data:${mime};base64,${readFileSync(new URL(f, builtin)).toString('base64')}`;
}
const html = buildStandaloneHtml({
  title: project.meta.title,
  runtimeJs: readFileSync(new URL('runtime.iife.js', dist), 'utf8'),
  project,
  files,
});
writeFileSync(new URL('demo.html', dist), html);
console.log(`dist/demo.html (${Math.round(html.length / 1024)} KB)`);
