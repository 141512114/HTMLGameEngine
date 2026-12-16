import type { BlockType, PropValue } from '../format/types';
import type { TextKey } from '../i18n/de';

export type PropKind = 'level3' | 'int' | 'bool' | 'choice';
export interface PropSpec {
  key: string;
  label: TextKey;
  kind: PropKind;
  default: PropValue;
  min?: number;
  max?: number;
  options?: { value: string; label: TextKey }[];
}
export interface BlockSpec {
  type: BlockType;
  label: TextKey;
  defaultAsset: string;
  props: PropSpec[];
}

const hidden: PropSpec = { key: 'hidden', label: 'prop.hidden', kind: 'bool', default: false };
const speed: PropSpec = { key: 'speed', label: 'prop.speed', kind: 'level3', default: 2 };

export const BLOCK_SPECS: Record<BlockType, BlockSpec> = {
  player: {
    type: 'player',
    label: 'block.player',
    defaultAsset: 'player',
    props: [
      speed,
      { key: 'jumpHeight', label: 'prop.jumpHeight', kind: 'level3', default: 2 },
      { key: 'lives', label: 'prop.lives', kind: 'int', default: 3, min: 1, max: 9 },
    ],
  },
  ground: { type: 'ground', label: 'block.ground', defaultAsset: 'grass', props: [] },
  platform: {
    type: 'platform',
    label: 'block.platform',
    defaultAsset: 'platform',
    props: [
      { key: 'widthTiles', label: 'prop.widthTiles', kind: 'int', default: 3, min: 1, max: 8 },
      { key: 'oneWay', label: 'prop.oneWay', kind: 'bool', default: false },
      {
        key: 'move',
        label: 'prop.move',
        kind: 'choice',
        default: 'none',
        options: [
          { value: 'none', label: 'move.none' },
          { value: 'horizontal', label: 'move.horizontal' },
          { value: 'vertical', label: 'move.vertical' },
        ],
      },
      {
        key: 'distanceTiles',
        label: 'prop.distanceTiles',
        kind: 'int',
        default: 4,
        min: 1,
        max: 20,
      },
      speed,
      hidden,
    ],
  },
  coin: {
    type: 'coin',
    label: 'block.coin',
    defaultAsset: 'coin',
    props: [
      { key: 'points', label: 'prop.points', kind: 'int', default: 10, min: 1, max: 100 },
      hidden,
    ],
  },
  enemy: {
    type: 'enemy',
    label: 'block.enemy',
    defaultAsset: 'enemy-slime',
    props: [
      speed,
      { key: 'turnAtEdges', label: 'prop.turnAtEdges', kind: 'bool', default: true },
      hidden,
    ],
  },
  spikes: { type: 'spikes', label: 'block.spikes', defaultAsset: 'spikes', props: [hidden] },
  goal: { type: 'goal', label: 'block.goal', defaultAsset: 'flag', props: [hidden] },
  door: { type: 'door', label: 'block.door', defaultAsset: 'door', props: [hidden] },
  deco: {
    type: 'deco',
    label: 'block.deco',
    defaultAsset: 'bush',
    props: [
      {
        key: 'layer',
        label: 'prop.layer',
        kind: 'choice',
        default: 'back',
        options: [
          { value: 'back', label: 'layer.back' },
          { value: 'front', label: 'layer.front' },
        ],
      },
      hidden,
    ],
  },
};
