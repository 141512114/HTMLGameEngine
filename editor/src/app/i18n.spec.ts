import { TextPipe } from './i18n';

describe('TextPipe', () => {
  it('returns the German text for a key', () => {
    expect(new TextPipe().transform('editor.title')).toBe('Spielbaukasten');
  });

  it('fills in variables', () => {
    expect(new TextPipe().transform('hud.score', { n: 3 })).toBe('Punkte: 3');
  });
});
