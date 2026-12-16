export const FORMAT_VERSION = 2;
export type SoundName = 'jump' | 'coin' | 'hit' | 'stomp' | 'goal';
export type BlockType =
  'player' | 'ground' | 'platform' | 'coin' | 'enemy' | 'spikes' | 'goal' | 'deco' | 'door';
export type Level3 = 1 | 2 | 3; // low / medium / high
export type PropValue = number | boolean | string;
export interface KeyBindings {
  left: string[];
  right: string[];
  jump: string[];
} // KeyboardEvent.code
export interface Settings {
  width: number;
  height: number;
  tileSize: number;
  gravity: Level3;
  keys: KeyBindings;
}
export interface Animation {
  frames: number[];
  fps: number;
}
export type AssetRef =
  | { id: string; kind: 'builtin'; builtinId: string }
  | {
      id: string;
      kind: 'image';
      name: string;
      dataUrl: string;
      frameWidth: number;
      frameHeight: number;
      animations: Record<string, Animation>;
      /** The art looks to the left (absent = right). */
      facesLeft?: boolean;
    };
export interface PlacedObject {
  id: string;
  type: Exclude<BlockType, 'ground'>;
  x: number;
  y: number;
  props: Record<string, PropValue>;
  asset?: string;
}
export type When =
  { kind: 'all-coins' } | { kind: 'touch'; object: string | null } | { kind: 'level-start' };
export type Then =
  | { kind: 'hide' | 'show'; object: string | null }
  | { kind: 'add-points'; amount: number }
  | { kind: 'add-life' }
  | { kind: 'complete-level' }
  | { kind: 'show-text'; text: string }
  | { kind: 'play-sound'; sound: SoundName };
export interface Rule {
  id: string;
  when: When;
  then: Then;
}
export interface Level {
  id: string;
  name: string;
  widthTiles: number;
  heightTiles: number;
  tiles: (string | null)[]; // row-major, length widthTiles*heightTiles, value = AssetRef.id or null
  objects: PlacedObject[];
  background: string | null;
  music: string | null;
  rules: Rule[];
}
export interface ProjectFile {
  formatVersion: number;
  meta: { title: string };
  settings: Settings;
  assets: AssetRef[];
  levels: Level[];
}
