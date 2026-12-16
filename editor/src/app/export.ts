import { InjectionToken } from '@angular/core';
import { buildStandaloneHtml, usedFiles, type ProjectFile } from '@hge/engine';
import { resolveFile } from './images';
import { zipStored } from './model/zip';

/** Where the export gets the game runtime and the builtin files from; tests replace it. */
export interface ExportSource {
  text(path: string): Promise<string>;
  bytes(path: string): Promise<Uint8Array>;
}

/** Relative to the page, like `builtin/`, so it also works under a sub-path such as GitHub Pages. */
const RUNTIME_PATH = 'runtime/runtime.iife.js';

const MIME: Record<string, string> = { png: 'image/png', ogg: 'audio/ogg' };

async function fetchOk(path: string): Promise<Response> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
}

export const EXPORT_SOURCE = new InjectionToken<ExportSource>('EXPORT_SOURCE', {
  providedIn: 'root',
  factory: () => ({
    text: async (path) => (await fetchOk(path)).text(),
    bytes: async (path) => new Uint8Array(await (await fetchOk(path)).arrayBuffer()),
  }),
});

/** `data:` URL for a builtin file; an unknown extension is an error, not a broken game. */
export function dataUrlFor(name: string, data: Uint8Array): string {
  const mime = MIME[name.split('.').pop()?.toLowerCase() ?? ''];
  if (!mime) throw new Error(`Unknown file type: ${name}`);
  let binary = '';
  for (let i = 0; i < data.length; i += 0x8000) {
    binary += String.fromCharCode(...data.subarray(i, i + 0x8000));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

/** The project without own pictures that no object, tile or background uses. */
function withoutUnusedImages(project: ProjectFile): ProjectFile {
  const used = new Set<string | null | undefined>(
    project.levels.flatMap((l) => [...l.objects.map((o) => o.asset), ...l.tiles, l.background]),
  );
  return { ...project, assets: project.assets.filter((a) => a.kind !== 'image' || used.has(a.id)) };
}

/** The game as a ZIP with one standalone `index.html`. Rejects without a result when anything fails. */
export async function exportGame(full: ProjectFile, source: ExportSource): Promise<Blob> {
  const project = withoutUnusedImages(full);
  const names = usedFiles(project);
  const [runtimeJs, ...contents] = await Promise.all([
    source.text(RUNTIME_PATH),
    ...names.map((name) => source.bytes(resolveFile(name))),
  ]);
  const files: Record<string, string> = {};
  names.forEach((name, i) => {
    files[name] = dataUrlFor(name, contents[i] as Uint8Array);
  });
  const html = buildStandaloneHtml({
    title: project.meta.title,
    runtimeJs,
    project,
    files,
  });
  const zip = zipStored([{ name: 'index.html', data: new TextEncoder().encode(html) }]);
  return new Blob([zip as BlobPart], { type: 'application/zip' });
}
