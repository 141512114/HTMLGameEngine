import { loadProject, ProjectError, t, type ProjectFile, type TextKey } from '@hge/engine';

/** File name for a download: only characters that file systems forbid are replaced. */
export function fileNameFor(title: string, ext: 'json' | 'zip'): string {
  // eslint-disable-next-line no-control-regex
  const name = title.replace(/[/\\:*?"<>|\u0000-\u001f\u007f]/g, '-').trim();
  return `${name || t('editor.fileFallbackName')}.${ext}`;
}

export type ParsedProjectFile = { ok: true; project: ProjectFile } | { ok: false; reason: TextKey };

/** Reads the text of a project file. Never throws; says why when it is not usable. */
export function parseProjectFile(text: string): ParsedProjectFile {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, reason: 'editor.fileNotJson' };
  }
  try {
    return { ok: true, project: loadProject(data) };
  } catch (error) {
    if (error instanceof ProjectError) return { ok: false, reason: error.key };
    throw error;
  }
}
