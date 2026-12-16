import { createEmptyProject, type ProjectFile, type Rule } from '@hge/engine';
import { deleteObject, placeObject, withLevel } from './doc';
import {
  addRule,
  deleteRule,
  objectChoices,
  objectName,
  ruleProblem,
  updateRule,
  withThenKind,
  withWhenKind,
} from './rules';

const lvl = (p: ProjectFile) => p.levels[0]!;
const ruleAt = (p: ProjectFile, i = 0) => lvl(p).rules[i]!;

function withObjects(types: Parameters<typeof placeObject>[2][]): {
  p: ProjectFile;
  ids: string[];
} {
  let p = createEmptyProject('t');
  const ids: string[] = [];
  types.forEach((type, i) => {
    const r = placeObject(p, 0, type, 32 * i, 0);
    p = r.project;
    ids.push(r.id);
  });
  return { p, ids };
}

describe('rules model', () => {
  it('addRule appends with a unique id', () => {
    const a = addRule(createEmptyProject('t'), 0);
    const b = addRule(a.project, 0);
    expect(a.id).toBe('rule-1');
    expect(b.id).toBe('rule-2');
    expect(lvl(b.project).rules.map((r) => r.id)).toEqual(['rule-1', 'rule-2']);
    expect(ruleAt(b.project)).toEqual({
      id: 'rule-1',
      when: { kind: 'all-coins' },
      then: { kind: 'hide', object: null },
    });
  });

  it('updateRule clamps amount', () => {
    const { project, id } = addRule(createEmptyProject('t'), 0);
    const next = updateRule(project, 0, {
      id,
      when: { kind: 'level-start' },
      then: { kind: 'add-points', amount: 5000 },
    });
    expect(ruleAt(next).then).toEqual({ kind: 'add-points', amount: 100 });
  });

  it('updateRule without change returns the same project', () => {
    const { project } = addRule(createEmptyProject('t'), 0);
    expect(updateRule(project, 0, ruleAt(project))).toBe(project);
    expect(updateRule(project, 0, { ...ruleAt(project), id: 'nope' })).toBe(project);
  });

  it('deleteRule', () => {
    const { project, id } = addRule(createEmptyProject('t'), 0);
    expect(lvl(deleteRule(project, 0, id)).rules).toEqual([]);
    expect(deleteRule(project, 0, 'nope')).toBe(project);
  });

  it('withWhenKind and withThenKind use defaults', () => {
    const r: Rule = {
      id: 'r',
      when: { kind: 'all-coins' },
      then: { kind: 'hide', object: 'obj-1' },
    };
    expect(withWhenKind(r, 'touch').when).toEqual({ kind: 'touch', object: null });
    expect(withThenKind(r, 'add-points').then).toEqual({ kind: 'add-points', amount: 10 });
    expect(withThenKind(r, 'show-text').then).toEqual({ kind: 'show-text', text: '' });
    expect(withThenKind(r, 'play-sound').then).toEqual({ kind: 'play-sound', sound: 'coin' });
    expect(withThenKind(r, 'add-life').then).toEqual({ kind: 'add-life' });
    expect(withThenKind(r, 'complete-level').then).toEqual({ kind: 'complete-level' });
    expect(withThenKind(r, 'hide')).toBe(r);
  });

  it('withThenKind keeps the object between hide and show', () => {
    const r: Rule = {
      id: 'r',
      when: { kind: 'all-coins' },
      then: { kind: 'hide', object: 'obj-1' },
    };
    expect(withThenKind(r, 'show').then).toEqual({ kind: 'show', object: 'obj-1' });
    expect(withThenKind(withThenKind(r, 'add-life'), 'show').then).toEqual({
      kind: 'show',
      object: null,
    });
  });

  it('objectName numbers per type', () => {
    const { p, ids } = withObjects(['coin', 'door', 'coin', 'player']);
    const level = lvl(p);
    expect(ids.map((id) => objectName(level, id))).toEqual([
      'Münze 1',
      'Tür 1',
      'Münze 2',
      'Spieler',
    ]);
    expect(objectName(level, 'missing')).toBeNull();
  });

  it('objectChoices excludes the player and solids for touch', () => {
    const { p, ids } = withObjects(['player', 'coin', 'goal', 'deco', 'door', 'platform']);
    const level = lvl(p);
    expect(objectChoices(level, 'touch').map((c) => c.id)).toEqual([ids[1], ids[2], ids[3]]);
    expect(objectChoices(level, 'target').map((c) => c.id)).toEqual(ids.slice(1));
    expect(objectChoices(level, 'touch')[0]).toEqual({ id: ids[1], name: 'Münze 1' });
  });

  it('ruleProblem: no object picked', () => {
    const rule: Rule = {
      id: 'r',
      when: { kind: 'level-start' },
      then: { kind: 'hide', object: null },
    };
    expect(ruleProblem(lvl(createEmptyProject('t')), rule)).toBe('rules.pickObject');
    const touch: Rule = {
      ...rule,
      when: { kind: 'touch', object: null },
      then: { kind: 'add-life' },
    };
    expect(ruleProblem(lvl(createEmptyProject('t')), touch)).toBe('rules.pickObject');
  });

  it('ruleProblem: object gone', () => {
    const rule: Rule = {
      id: 'r',
      when: { kind: 'level-start' },
      then: { kind: 'show', object: 'obj-99' },
    };
    expect(ruleProblem(lvl(createEmptyProject('t')), rule)).toBe('rules.objectGone');
  });

  it('ruleProblem: all-coins needs a visible coin', () => {
    const rule: Rule = {
      id: 'r',
      when: { kind: 'all-coins' },
      then: { kind: 'add-life' },
    };
    const { p, ids } = withObjects(['coin']);
    expect(ruleProblem(lvl(p), rule)).toBeNull();
    expect(ruleProblem(lvl(createEmptyProject('t')), rule)).toBe('rules.noCoins');
    const hidden = lvl({
      ...p,
      levels: [
        {
          ...lvl(p),
          objects: lvl(p).objects.map((o) => ({ ...o, props: { ...o.props, hidden: true } })),
        },
      ],
    });
    expect(ids).toHaveLength(1);
    expect(ruleProblem(hidden, rule)).toBe('rules.noCoins');
  });

  it('ruleProblem: an empty or blank text asks for a text', () => {
    const level = lvl(createEmptyProject('t'));
    const withText = (text: string): Rule => ({
      id: 'r',
      when: { kind: 'level-start' },
      then: { kind: 'show-text', text },
    });
    expect(ruleProblem(level, withText(''))).toBe('rules.enterText');
    expect(ruleProblem(level, withText('   '))).toBe('rules.enterText');
    expect(ruleProblem(level, withText('Hallo'))).toBeNull();
  });

  it('deleting and restoring an object clears objectGone', () => {
    const { p, ids } = withObjects(['door']);
    const rule: Rule = {
      id: 'r',
      when: { kind: 'level-start' },
      then: { kind: 'hide', object: ids[0]! },
    };
    const deleted = deleteObject(p, 0, ids[0]!);
    expect(ruleProblem(lvl(deleted), rule)).toBe('rules.objectGone');
    expect(ruleProblem(lvl(p), rule)).toBeNull();
  });

  it('never reuses the id of a deleted object that a rule still references', () => {
    const { p, ids } = withObjects(['door']);
    const rule: Rule = {
      id: 'r',
      when: { kind: 'level-start' },
      then: { kind: 'hide', object: ids[0]! },
    };
    const deleted = deleteObject(
      withLevel(p, 0, (l) => ({ ...l, rules: [rule] })),
      0,
      ids[0]!,
    );
    for (const type of ['door', 'player'] as const) {
      const placed = placeObject(deleted, 0, type, 0, 0);
      expect(placed.id).not.toBe(ids[0]);
      expect(ruleProblem(lvl(placed.project), rule)).toBe('rules.objectGone');
    }
  });

  it('ruleProblem: an object of the wrong purpose counts as gone', () => {
    const { p, ids } = withObjects(['platform', 'player', 'coin']);
    const touch = (object: string): Rule => ({
      id: 'r',
      when: { kind: 'touch', object },
      then: { kind: 'add-life' },
    });
    const hide = (object: string): Rule => ({
      id: 'r',
      when: { kind: 'level-start' },
      then: { kind: 'hide', object },
    });
    expect(ruleProblem(lvl(p), touch(ids[0]!))).toBe('rules.objectGone');
    expect(ruleProblem(lvl(p), hide(ids[1]!))).toBe('rules.objectGone');
    expect(ruleProblem(lvl(p), touch(ids[2]!))).toBeNull();
    expect(ruleProblem(lvl(p), hide(ids[0]!))).toBeNull();
  });
});
