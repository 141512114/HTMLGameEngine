export const de = {
  'game.won': 'Geschafft!',
  'game.over': 'Game Over',
  'game.restartHint': 'Leertaste: nochmal spielen',
  'game.loadFailed': 'Das Spiel konnte nicht geladen werden.',
  'game.noPlayer': 'In diesem Level fehlt ein Spieler.',
  'hud.score': 'Punkte: {n}',
  'hud.lives': 'Leben: {n}',
  'project.invalid': 'Die Projektdatei ist beschädigt.',
  'project.tooNew': 'Diese Projektdatei stammt aus einer neueren Version.',
  'project.untitled': 'Mein Spiel',
  'editor.title': 'Spielbaukasten',
  'editor.levelName': 'Level {n}',
  'demo.title': 'Beispielspiel',
  'demo.level1': 'Wiese',
  'demo.level2': 'Schlucht',
  'level.first': 'Level 1',
  'block.player': 'Spieler',
  'block.ground': 'Boden',
  'block.platform': 'Plattform',
  'block.coin': 'Münze',
  'block.enemy': 'Gegner',
  'block.spikes': 'Stacheln',
  'block.goal': 'Ziel',
  'block.deco': 'Dekoration',
  'prop.speed': 'Tempo',
  'prop.jumpHeight': 'Sprunghöhe',
  'prop.lives': 'Leben',
  'prop.widthTiles': 'Breite',
  'prop.oneWay': 'Von unten durchspringbar',
  'prop.move': 'Bewegung',
  'prop.distanceTiles': 'Strecke',
  'prop.points': 'Punkte',
  'prop.turnAtEdges': 'Dreht an Kanten um',
  'prop.layer': 'Ebene',
  'level3.1': 'niedrig',
  'level3.2': 'mittel',
  'level3.3': 'hoch',
  'move.none': 'keine',
  'move.horizontal': 'waagerecht',
  'move.vertical': 'senkrecht',
  'layer.back': 'hinten',
  'layer.front': 'vorne',
} as const;

export type TextKey = keyof typeof de;

export function t(key: TextKey, vars?: Record<string, string | number>): string {
  const text: string = de[key];
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
