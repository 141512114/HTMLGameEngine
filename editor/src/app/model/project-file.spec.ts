import { createDemoProject, createEmptyProject, t } from '@hge/engine';
import { fileNameFor, parseProjectFile } from './project-file';

describe('fileNameFor', () => {
  it('replaces only forbidden characters', () => {
    expect(fileNameFor('Mein Spiel: Teil 1/2', 'json')).toBe('Mein Spiel- Teil 1-2.json');
    expect(fileNameFor('a\\b*c?d"e<f>g|h', 'json')).toBe('a-b-c-d-e-f-g-h.json');
    expect(fileNameFor('a\u0000b\u001fc', 'json')).toBe('a-b-c.json');
  });

  it('keeps umlauts and picks the extension', () => {
    expect(fileNameFor('Größe', 'zip')).toBe('Größe.zip');
  });

  it('falls back to the German default name for an empty title', () => {
    expect(fileNameFor('', 'json')).toBe(`${t('editor.fileFallbackName')}.json`);
    expect(fileNameFor('   ', 'json')).toBe(`${t('editor.fileFallbackName')}.json`);
  });
});

describe('parseProjectFile', () => {
  it('rejects text that is not JSON', () => {
    expect(parseProjectFile('nicht json')).toEqual({ ok: false, reason: 'editor.fileNotJson' });
  });

  it('rejects a newer format version', () => {
    const text = JSON.stringify({ ...createEmptyProject('X'), formatVersion: 99 });
    expect(parseProjectFile(text)).toEqual({ ok: false, reason: 'project.tooNew' });
  });

  it('rejects JSON that is not a project', () => {
    expect(parseProjectFile('{"a":1}')).toEqual({ ok: false, reason: 'project.invalid' });
  });

  it('ignores a leading byte order mark', () => {
    const demo = createDemoProject();
    expect(parseProjectFile('\uFEFF' + JSON.stringify(demo))).toEqual({ ok: true, project: demo });
  });

  it('reads a saved project back', () => {
    const demo = createDemoProject();
    expect(parseProjectFile(JSON.stringify(demo, null, 2))).toEqual({ ok: true, project: demo });
  });
});
