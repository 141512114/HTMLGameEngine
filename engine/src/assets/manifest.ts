import type { Animation } from '../format/types';
import type { SoundName } from '../world/world';

export interface BuiltinSheet {
  file: string;
  frameWidth: number;
  frameHeight: number;
}
export interface BuiltinAsset {
  sheet: string;
  animations: Record<string, Animation>;
  /** The art looks to the left; Kenney characters do. Default: right. */
  facesLeft?: boolean;
  category:
    | 'tile'
    | 'player'
    | 'enemy'
    | 'coin'
    | 'spikes'
    | 'goal'
    | 'platform'
    | 'door'
    | 'deco'
    | 'background';
}

// Kenney "Pixel Platformer" (CC0). Packed sheets without spacing; frame = row * columns + column.
export const BUILTIN_SHEETS: Record<string, BuiltinSheet> = {
  tiles: { file: 'tilemap_packed.png', frameWidth: 18, frameHeight: 18 }, // 20 x 9
  characters: { file: 'tilemap-characters_packed.png', frameWidth: 24, frameHeight: 24 }, // 9 x 3
  backgrounds: { file: 'tilemap-backgrounds_packed.png', frameWidth: 64, frameHeight: 72 }, // 3 panels
};

/** Tile size of the Kenney set; the default project tile size. */
export const TILE_SIZE: number = BUILTIN_SHEETS['tiles']?.frameWidth ?? 18;

const still = (frame: number): Record<string, Animation> => ({ idle: { frames: [frame], fps: 1 } });

export const BUILTIN_ASSETS: Record<string, BuiltinAsset> = {
  player: {
    sheet: 'characters',
    category: 'player',
    facesLeft: true,
    animations: {
      idle: { frames: [0], fps: 1 },
      run: { frames: [0, 1], fps: 8 },
      jump: { frames: [1], fps: 1 },
    },
  },
  'enemy-slime': {
    sheet: 'characters',
    category: 'enemy',
    facesLeft: true,
    animations: { idle: { frames: [18], fps: 1 }, run: { frames: [18, 19], fps: 6 } },
  },
  grass: { sheet: 'tiles', category: 'tile', animations: still(1) },
  dirt: { sheet: 'tiles', category: 'tile', animations: still(141) },
  coin: { sheet: 'tiles', category: 'coin', animations: { idle: { frames: [151, 152], fps: 4 } } },
  spikes: { sheet: 'tiles', category: 'spikes', animations: still(68) },
  flag: { sheet: 'tiles', category: 'goal', animations: { idle: { frames: [111, 112], fps: 3 } } },
  platform: { sheet: 'tiles', category: 'platform', animations: still(49) },
  door: { sheet: 'tiles', category: 'door', animations: still(130) },
  bush: { sheet: 'tiles', category: 'deco', animations: still(124) },
  'bg-sky': { sheet: 'backgrounds', category: 'background', animations: still(0) },
};

export const BUILTIN_SOUNDS: Record<SoundName, string> = {
  jump: 'phaseJump1.ogg',
  coin: 'pepSound1.ogg',
  hit: 'lowDown.ogg',
  stomp: 'zap1.ogg',
  goal: 'powerUp5.ogg',
};
