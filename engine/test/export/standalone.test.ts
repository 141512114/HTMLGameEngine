// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { buildStandaloneHtml } from '../../src/export/standalone';
import { createEmptyProject } from '../../src/format/load';

const TITLE = 'Mein "Spiel" </script><b>';

function build() {
  const project = createEmptyProject('x');
  project.meta.title = TITLE;
  project.levels[0]!.name = 'Übergröße </script><i>';
  const html = buildStandaloneHtml({
    title: TITLE,
    runtimeJs: 'window.__ran = 1;',
    project,
    files: { 'a.png': 'data:image/png;base64,AAAA' },
  });
  return { project, html };
}

describe('buildStandaloneHtml', () => {
  it('has no module scripts and no external URLs', () => {
    const { html } = build();
    expect(html).not.toContain('type="module"');
    expect(html).not.toContain('src="http');
  });

  it('survives hostile title and level name', () => {
    const { project, html } = build();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.title).toBe(TITLE);
    expect(JSON.parse(doc.getElementById('game-data')?.textContent ?? '')).toEqual(project);
    expect(JSON.parse(doc.getElementById('game-files')?.textContent ?? '')).toEqual({
      'a.png': 'data:image/png;base64,AAAA',
    });
    expect(doc.getElementById('game')!.tagName).toBe('CANVAS');
    expect(doc.querySelectorAll('script').length).toBe(3);
  });
});
