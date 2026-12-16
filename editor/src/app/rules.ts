import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import {
  MAX_RULE_TEXT,
  t,
  type Level,
  type Rule,
  type SoundName,
  type TextKey,
  type Then,
  type When,
} from '@hge/engine';
import { TextPipe } from './i18n';
import {
  addRule,
  deleteRule,
  objectChoices,
  ruleProblem,
  updateRule,
  withThenKind,
  withWhenKind,
} from './model/rules';
import { Store } from './store';

const WHENS: When['kind'][] = ['all-coins', 'touch', 'level-start'];
const THENS: Then['kind'][] = [
  'hide',
  'show',
  'add-points',
  'add-life',
  'complete-level',
  'show-text',
  'play-sound',
];
const SOUNDS: SoundName[] = ['jump', 'coin', 'hit', 'stomp', 'goal'];

/** The "When ... then ..." rules of the current level, one sentence per row. */
@Component({
  selector: 'app-rules',
  imports: [TextPipe, NgTemplateOutlet],
  host: { class: 'panel', role: 'region', 'aria-labelledby': 'rules-title' },
  template: `
    <h2 class="panel__title" id="rules-title">{{ title() }}</h2>
    @if (level().rules.length === 0) {
      <p class="hint">{{ 'rules.empty' | t }}</p>
    }
    @for (rule of level().rules; track rule.id) {
      @let problem = problemOf(rule);
      <div
        class="rule"
        role="group"
        [class.rule--problem]="problem"
        [attr.aria-describedby]="problem ? 'problem-' + rule.id : null"
      >
        <span class="word">{{ 'rules.if' | t }}</span>
        <select
          class="input"
          data-field="when"
          [attr.aria-label]="'rules.if' | t"
          (change)="setWhen(rule, $event)"
        >
          @for (kind of whens; track kind) {
            <option [value]="kind" [selected]="rule.when.kind === kind">
              {{ whenLabel(kind) | t }}
            </option>
          }
        </select>
        @if (rule.when.kind === 'touch') {
          <ng-container
            *ngTemplateOutlet="
              objectSelect;
              context: { rule, field: 'when-object', id: rule.when.object, purpose: 'touch' }
            "
          />
        }
        <span class="word">{{ 'rules.then' | t }}</span>
        @if (rule.then.kind === 'hide' || rule.then.kind === 'show') {
          <ng-container
            *ngTemplateOutlet="
              objectSelect;
              context: { rule, field: 'then-object', id: rule.then.object, purpose: 'target' }
            "
          />
        }
        <select
          class="input"
          data-field="then"
          [attr.aria-label]="'rules.then' | t"
          (change)="setThen(rule, $event)"
        >
          @for (kind of thens; track kind) {
            <option [value]="kind" [selected]="rule.then.kind === kind">
              {{ thenLabel(kind) | t }}
            </option>
          }
        </select>
        @switch (rule.then.kind) {
          @case ('add-points') {
            <input
              type="number"
              class="input input--number"
              data-field="amount"
              min="1"
              max="100"
              [attr.aria-label]="'rules.amount' | t"
              [value]="rule.then.amount"
              (change)="setAmount(rule, $event)"
            />
          }
          @case ('show-text') {
            <input
              type="text"
              class="input input--text"
              data-field="text"
              [attr.maxlength]="maxText"
              [attr.aria-label]="'rules.text' | t"
              [value]="rule.then.text"
              (change)="setText(rule, $event)"
            />
          }
          @case ('play-sound') {
            <select
              class="input"
              data-field="sound"
              [attr.aria-label]="'rules.sound' | t"
              (change)="setSound(rule, $event)"
            >
              @for (s of sounds; track s) {
                <option [value]="s" [selected]="rule.then.sound === s">
                  {{ soundLabel(s) | t }}
                </option>
              }
            </select>
          }
        }
        <button
          type="button"
          class="button button--small"
          [attr.aria-label]="'rules.delete' | t"
          [title]="'rules.delete' | t"
          (click)="remove(rule)"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="m5 5 10 10M15 5 5 15"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
            />
          </svg>
        </button>
        @if (problem) {
          <p class="problem" [id]="'problem-' + rule.id">{{ problem | t }}</p>
        }
      </div>
    }
    <button type="button" class="button add" (click)="add()">{{ 'rules.add' | t }}</button>

    <ng-template #objectSelect let-rule="rule" let-field="field" let-id="id" let-purpose="purpose">
      <select
        class="input"
        [attr.data-field]="field"
        [attr.aria-label]="'rules.object' | t"
        (change)="setObject(rule, field, $event)"
      >
        <option value="" disabled [selected]="!known(id, purpose)">{{ 'rules.object' | t }}</option>
        @for (c of choices(purpose); track c.id) {
          <option [value]="c.id" [selected]="id === c.id">{{ c.name }}</option>
        }
      </select>
    </ng-template>
  `,
  styles: `
    :host {
      /* The stage keeps the height; a long list scrolls inside the panel. */
      max-height: 200px;
      overflow-y: auto;
    }
    .rule {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-2);
      border: 2px solid var(--line);
      border-radius: var(--radius);
    }
    .rule--problem {
      border-color: var(--dirt);
    }
    .word {
      font-weight: 600;
    }
    .input {
      min-height: 36px;
      padding: 0 var(--space-2);
      border: var(--border);
      border-radius: var(--radius);
      background: var(--paper);
      color: var(--ink);
      font: inherit;
    }
    .input--number {
      width: 72px;
    }
    .input--text {
      width: 240px;
    }
    .problem {
      flex-basis: 100%;
      margin: 0;
      color: var(--dirt-dark);
      font-weight: 600;
    }
    .add {
      align-self: flex-start;
    }
  `,
})
export class Rules {
  private readonly store = inject(Store);
  protected readonly whens = WHENS;
  protected readonly thens = THENS;
  protected readonly sounds = SOUNDS;
  protected readonly maxText = MAX_RULE_TEXT;

  protected readonly level = computed<Level>(
    () => this.store.project().levels[this.store.levelIndex()]!,
  );
  protected readonly title = computed(() => t('rules.title', { level: this.level().name }));

  protected whenLabel(kind: When['kind']): TextKey {
    return `when.${kind}`;
  }
  protected thenLabel(kind: Then['kind']): TextKey {
    return `then.${kind}`;
  }
  protected soundLabel(s: SoundName): TextKey {
    return `sound.${s}`;
  }
  protected problemOf(rule: Rule): TextKey | null {
    return ruleProblem(this.level(), rule);
  }
  protected choices(purpose: 'touch' | 'target') {
    return objectChoices(this.level(), purpose);
  }
  protected known(id: string | null, purpose: 'touch' | 'target'): boolean {
    return id !== null && this.choices(purpose).some((c) => c.id === id);
  }

  protected add(): void {
    const level = this.store.levelIndex();
    this.store.change((p) => addRule(p, level).project);
  }

  protected remove(rule: Rule): void {
    const level = this.store.levelIndex();
    this.store.change((p) => deleteRule(p, level, rule.id));
  }

  protected setWhen(rule: Rule, event: Event): void {
    this.write(withWhenKind(rule, this.value(event) as When['kind']));
  }

  protected setThen(rule: Rule, event: Event): void {
    this.write(withThenKind(rule, this.value(event) as Then['kind']));
  }

  protected setObject(rule: Rule, field: 'when-object' | 'then-object', event: Event): void {
    const object = this.value(event);
    if (field === 'when-object' && rule.when.kind === 'touch')
      this.write({ ...rule, when: { kind: 'touch', object } });
    else if (field === 'then-object' && (rule.then.kind === 'hide' || rule.then.kind === 'show'))
      this.write({ ...rule, then: { kind: rule.then.kind, object } });
  }

  protected setSound(rule: Rule, event: Event): void {
    this.write({ ...rule, then: { kind: 'play-sound', sound: this.value(event) as SoundName } });
  }

  protected setAmount(rule: Rule, event: Event): void {
    const input = event.target as HTMLInputElement;
    const amount = input.value.trim() === '' ? NaN : Number(input.value);
    if (Number.isFinite(amount)) this.write({ ...rule, then: { kind: 'add-points', amount } });
    // The value may have been clamped, or stayed the same; show what the project holds.
    const now = this.current(rule.id)?.then;
    input.value = String(now?.kind === 'add-points' ? now.amount : '');
  }

  protected setText(rule: Rule, event: Event): void {
    const input = event.target as HTMLInputElement;
    this.write({ ...rule, then: { kind: 'show-text', text: input.value } });
    const now = this.current(rule.id)?.then;
    input.value = now?.kind === 'show-text' ? now.text : '';
  }

  private current(id: string): Rule | undefined {
    return this.level().rules.find((r) => r.id === id);
  }

  private value(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  private write(rule: Rule): void {
    const level = this.store.levelIndex();
    this.store.change((p) => updateRule(p, level, rule));
  }
}
