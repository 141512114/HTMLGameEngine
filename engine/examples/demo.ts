import { BLOCK_SPECS } from '../src/blocks/specs';
import { DEFAULT_TILE_SIZE } from '../src/format/load';
import { t } from '../src/i18n/de';
import { FORMAT_VERSION } from '../src/format/types';
import type {
  AssetRef,
  BlockType,
  Level,
  PlacedObject,
  ProjectFile,
  PropValue,
} from '../src/format/types';

/** Builtin asset IDs the demo uses; Task 8 must define all of them. */
export const DEMO_BUILTIN_IDS = [
  'player',
  'grass',
  'dirt',
  'coin',
  'enemy-slime',
  'spikes',
  'flag',
  'platform',
  'door',
  'bush',
  'bg-sky',
] as const;

const W = 60;
const H = 15;

function defaults(type: BlockType): Record<string, PropValue> {
  return Object.fromEntries(BLOCK_SPECS[type].props.map((p) => [p.key, p.default]));
}

function makeLevel(
  id: string,
  name: string,
  gaps: number[],
  build: (
    set: (
      type: Exclude<BlockType, 'ground'>,
      x: number,
      y: number,
      props?: Record<string, PropValue>,
    ) => void,
  ) => void,
): Level {
  const tiles: (string | null)[] = new Array<string | null>(W * H).fill(null);
  for (let x = 0; x < W; x++) {
    if (gaps.includes(x)) continue;
    tiles[(H - 2) * W + x] = 'grass';
    tiles[(H - 1) * W + x] = 'dirt';
  }
  const objects: PlacedObject[] = [];
  build((type, x, y, props = {}) => {
    objects.push({
      id: `${id}-${type}-${objects.length + 1}`,
      type,
      x: x * DEFAULT_TILE_SIZE,
      y: y * DEFAULT_TILE_SIZE,
      props: { ...defaults(type), ...props },
    });
  });
  return {
    id,
    name,
    widthTiles: W,
    heightTiles: H,
    tiles,
    objects,
    background: 'bg-sky',
    music: null,
    rules: [],
  };
}

export function createDemoProject(): ProjectFile {
  const assets: AssetRef[] = DEMO_BUILTIN_IDS.map((id) => ({ id, kind: 'builtin', builtinId: id }));
  const ground = H - 2; // row of the grass surface
  const level1 = makeLevel('level-1', t('demo.level1'), [20, 21], (set) => {
    set('player', 2, ground - 1);
    set('platform', 12, ground - 3);
    set('platform', 24, ground - 3, { move: 'horizontal', distanceTiles: 3 });
    for (const x of [5, 6, 7, 13, 14]) set('coin', x, x > 10 ? ground - 4 : ground - 2);
    set('enemy', 32, ground - 1);
    set('spikes', 40, ground - 1);
    set('deco', 9, ground - 1);
    set('goal', 55, ground - 1);
  });
  const level2 = makeLevel('level-2', t('demo.level2'), [15, 16, 17, 30, 31], (set) => {
    set('player', 2, ground - 1);
    set('platform', 14, ground - 3, { widthTiles: 5, oneWay: true });
    set('platform', 29, ground - 3, { move: 'vertical', distanceTiles: 2 });
    for (const x of [15, 16, 17, 30]) set('coin', x, ground - 5);
    set('enemy', 24, ground - 1, { speed: 3 });
    set('spikes', 38, ground - 1);
    set('spikes', 39, ground - 1);
    set('goal', 56, ground - 1);
  });
  return {
    formatVersion: FORMAT_VERSION,
    meta: { title: t('demo.title') },
    settings: {
      width: 480,
      height: 270,
      tileSize: DEFAULT_TILE_SIZE,
      gravity: 2,
      keys: {
        left: ['ArrowLeft', 'KeyA'],
        right: ['ArrowRight', 'KeyD'],
        jump: ['Space', 'ArrowUp', 'KeyW'],
      },
    },
    assets,
    levels: [level1, level2],
  };
}
