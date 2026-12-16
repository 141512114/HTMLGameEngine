import {
  BLOCK_SPECS,
  clampRule,
  t,
  type BlockType,
  type Level,
  type ProjectFile,
  type Rule,
  type TextKey,
  type Then,
  type When,
} from '@hge/engine';
import { levelAt, uniqueId, withLevel } from './doc';

export function addRule(p: ProjectFile, level: number): { project: ProjectFile; id: string } {
  levelAt(p, level);
  const id = uniqueId(
    'rule',
    p.levels.flatMap((l) => l.rules.map((r) => r.id)),
  );
  const rule: Rule = { id, when: { kind: 'all-coins' }, then: { kind: 'hide', object: null } };
  return { project: withLevel(p, level, (l) => ({ ...l, rules: [...l.rules, rule] })), id };
}

export function updateRule(p: ProjectFile, level: number, rule: Rule): ProjectFile {
  const target = levelAt(p, level);
  const old = target.rules.find((r) => r.id === rule.id);
  if (!old) return p;
  const next = clampRule(rule, target.objects);
  if (JSON.stringify(next) === JSON.stringify(old)) return p;
  return withLevel(p, level, (l) => ({
    ...l,
    rules: l.rules.map((r) => (r.id === rule.id ? next : r)),
  }));
}

export function deleteRule(p: ProjectFile, level: number, id: string): ProjectFile {
  if (!levelAt(p, level).rules.some((r) => r.id === id)) return p;
  return withLevel(p, level, (l) => ({ ...l, rules: l.rules.filter((r) => r.id !== id) }));
}

export function withWhenKind(rule: Rule, kind: When['kind']): Rule {
  if (rule.when.kind === kind) return rule;
  const when: When = kind === 'touch' ? { kind, object: null } : { kind };
  return { ...rule, when };
}

export function withThenKind(rule: Rule, kind: Then['kind']): Rule {
  const old = rule.then;
  if (old.kind === kind) return rule;
  let then: Then;
  switch (kind) {
    case 'hide':
    case 'show':
      then = { kind, object: old.kind === 'hide' || old.kind === 'show' ? old.object : null };
      break;
    case 'add-points':
      then = { kind, amount: 10 };
      break;
    case 'show-text':
      then = { kind, text: '' };
      break;
    case 'play-sound':
      then = { kind, sound: 'coin' };
      break;
    default:
      then = { kind };
  }
  return { ...rule, then };
}

function nameOf(level: Level, index: number): string {
  const type = level.objects[index]!.type;
  const label = t(BLOCK_SPECS[type].label);
  if (type === 'player') return label;
  const n = level.objects.slice(0, index + 1).filter((o) => o.type === type).length;
  return `${label} ${n}`;
}

export function objectName(level: Level, id: string): string | null {
  const i = level.objects.findIndex((o) => o.id === id);
  return i < 0 ? null : nameOf(level, i);
}

const TOUCHABLE: BlockType[] = ['coin', 'goal', 'deco'];

export function objectChoices(
  level: Level,
  purpose: 'touch' | 'target',
): { id: string; name: string }[] {
  return level.objects.flatMap((o, i) =>
    (purpose === 'touch' ? TOUCHABLE.includes(o.type) : o.type !== 'player')
      ? [{ id: o.id, name: nameOf(level, i) }]
      : [],
  );
}

export function ruleProblem(level: Level, rule: Rule): TextKey | null {
  const refs = [rule.when, rule.then].flatMap((x) => ('object' in x ? [x.object] : []));
  if (refs.some((r) => r === null)) return 'rules.pickObject';
  if (refs.some((r) => !level.objects.some((o) => o.id === r))) return 'rules.objectGone';
  // An object that exists but does not fit (hand-made file) is as good as gone.
  const touch = rule.when.kind === 'touch' ? rule.when.object : null;
  const target = rule.then.kind === 'hide' || rule.then.kind === 'show' ? rule.then.object : null;
  if (
    (touch !== null && !objectChoices(level, 'touch').some((c) => c.id === touch)) ||
    (target !== null && !objectChoices(level, 'target').some((c) => c.id === target))
  )
    return 'rules.objectGone';
  if (rule.then.kind === 'show-text' && rule.then.text.trim() === '') return 'rules.enterText';
  if (
    rule.when.kind === 'all-coins' &&
    !level.objects.some((o) => o.type === 'coin' && o.props['hidden'] !== true)
  )
    return 'rules.noCoins';
  return null;
}
