import type { Level3, PlacedObject, PropValue } from '../format/types';
import { asLevel3 } from './physics';
import { BLOCK_SPECS } from './specs';

function raw(obj: PlacedObject, key: string): PropValue | undefined {
  return obj.props[key] ?? BLOCK_SPECS[obj.type].props.find((p) => p.key === key)?.default;
}

export function numProp(obj: PlacedObject, key: string): number {
  const v = raw(obj, key);
  return typeof v === 'number' ? v : 0;
}
export function boolProp(obj: PlacedObject, key: string): boolean {
  return raw(obj, key) === true;
}
export function strProp(obj: PlacedObject, key: string): string {
  const v = raw(obj, key);
  return typeof v === 'string' ? v : '';
}
export function levelProp(obj: PlacedObject, key: string): Level3 {
  return asLevel3(raw(obj, key), 2);
}
