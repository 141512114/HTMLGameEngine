import { formatDateTime, TextPipe } from './i18n';

describe('TextPipe', () => {
  it('returns the German text for a key', () => {
    expect(new TextPipe().transform('editor.title')).toBe('Spielbaukasten');
  });

  it('fills in variables', () => {
    expect(new TextPipe().transform('hud.score', { n: 3 })).toBe('Punkte: 3');
  });
});

describe('formatDateTime', () => {
  it('writes a German date with time', () => {
    expect(formatDateTime(new Date(2026, 11, 8, 14, 3).getTime())).toBe('08.12.2026, 14:03');
  });
});
