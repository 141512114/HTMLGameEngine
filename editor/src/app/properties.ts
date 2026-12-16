import { Component, computed, inject } from '@angular/core';
import { BLOCK_SPECS, t, type PlacedObject, type PropSpec, type TextKey } from '@hge/engine';
import { TextPipe } from './i18n';
import { deleteObject, setObjectAsset, setProp } from './model/doc';
import { objectName } from './model/rules';
import { Store } from './store';

const STEPS: readonly { value: number; label: TextKey }[] = [
  { value: 1, label: 'level3.1' },
  { value: 2, label: 'level3.2' },
  { value: 3, label: 'level3.3' },
];

/** Settings of the selected object, one field per property of its block. */
@Component({
  selector: 'app-properties',
  imports: [TextPipe],
  host: { class: 'panel', role: 'region', 'aria-labelledby': 'properties-title' },
  template: `
    <h2 class="panel__title" id="properties-title">{{ 'editor.properties' | t }}</h2>
    @if (selected(); as obj) {
      <h3 class="name">{{ nameOf(obj) }}</h3>
      @for (prop of specOf(obj).props; track prop.key) {
        @let id = 'prop-' + prop.key;
        @let value = obj.props[prop.key];
        @switch (prop.kind) {
          @case ('level3') {
            <div class="field">
              <label [for]="id">{{ prop.label | t }}</label>
              <input
                type="range"
                min="1"
                max="3"
                step="1"
                [id]="id"
                [value]="value"
                [attr.aria-valuetext]="stepLabel(value) | t"
                (change)="setNumber(obj, prop, $event)"
              />
              <div class="steps" aria-hidden="true">
                @for (step of steps; track step.value) {
                  <span [class.on]="value === step.value">{{ step.label | t }}</span>
                }
              </div>
            </div>
          }
          @case ('int') {
            <div class="field">
              <label [for]="id">{{ prop.label | t }}</label>
              <input
                type="number"
                class="input"
                [id]="id"
                [min]="prop.min ?? null"
                [max]="prop.max ?? null"
                [value]="value"
                (change)="setNumber(obj, prop, $event)"
              />
            </div>
          }
          @case ('bool') {
            <div class="field field--row">
              <label [for]="id">{{ prop.label | t }}</label>
              <input
                type="checkbox"
                role="switch"
                class="switch"
                [id]="id"
                [checked]="value === true"
                (change)="setBool(obj, prop, $event)"
              />
            </div>
          }
          @case ('choice') {
            <div class="field">
              <label [for]="id">{{ prop.label | t }}</label>
              <select class="input" [id]="id" (change)="setChoice(obj, prop, $event)">
                @for (option of prop.options ?? []; track option.value) {
                  <option [value]="option.value" [selected]="value === option.value">
                    {{ option.label | t }}
                  </option>
                }
              </select>
            </div>
          }
        }
      }
      <div class="field">
        <label for="prop-image">{{ 'editor.image' | t }}</label>
        <select class="input" id="prop-image" (change)="setImage(obj, $event)">
          @if (obj.asset && !isOwnImage(obj.asset)) {
            <!-- A picture set elsewhere (e.g. in the file); picking Standard must still reset it. -->
            <option value="other" disabled [selected]="true">{{ 'editor.imageOther' | t }}</option>
          }
          <option value="" [selected]="!obj.asset">{{ 'editor.imageDefault' | t }}</option>
          @for (image of ownImages(); track image.id) {
            <option [value]="image.id" [selected]="obj.asset === image.id">{{ image.name }}</option>
          }
        </select>
      </div>
      <button type="button" class="button remove" (click)="remove(obj)">
        {{ 'editor.delete' | t }}
      </button>
    } @else {
      <p class="hint">{{ 'editor.propertiesEmpty' | t }}</p>
    }
  `,
  styles: `
    :host {
      overflow-y: auto;
    }
    .name {
      font-size: var(--text-l);
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      font-weight: 600;
    }
    .field--row {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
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
    input[type='range'] {
      margin: 0;
      accent-color: var(--grass);
    }
    .steps {
      display: flex;
      justify-content: space-between;
      color: var(--ink-muted);
      font-size: 13px;
    }
    .steps .on {
      color: var(--ink);
    }
    .switch {
      flex: none;
      position: relative;
      width: 44px;
      height: 26px;
      margin: 0;
      border: var(--border);
      border-radius: 13px;
      background: var(--line);
      appearance: none;
      cursor: pointer;
    }
    .switch::before {
      content: '';
      position: absolute;
      top: 2px;
      left: 2px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--paper);
      box-shadow: 0 0 0 2px var(--ink);
    }
    .switch:checked {
      background: var(--grass);
    }
    .switch:checked::before {
      left: 20px;
    }
    .remove {
      align-self: flex-start;
      margin-top: var(--space-2);
    }
  `,
})
export class Properties {
  private readonly store = inject(Store);
  protected readonly steps = STEPS;

  protected readonly selected = computed<PlacedObject | null>(() => {
    const id = this.store.selection();
    const level = this.store.project().levels[this.store.levelIndex()];
    return level?.objects.find((o) => o.id === id) ?? null;
  });
  protected readonly ownImages = computed(() =>
    this.store.project().assets.filter((a) => a.kind === 'image'),
  );

  protected nameOf(obj: PlacedObject): string {
    const level = this.store.project().levels[this.store.levelIndex()]!;
    return objectName(level, obj.id) ?? t(BLOCK_SPECS[obj.type].label);
  }

  protected specOf(obj: PlacedObject) {
    return BLOCK_SPECS[obj.type];
  }

  protected isOwnImage(id: string): boolean {
    return this.ownImages().some((a) => a.id === id);
  }

  protected stepLabel(value: unknown): TextKey {
    return STEPS.find((s) => s.value === value)?.label ?? 'level3.2';
  }

  protected setNumber(obj: PlacedObject, prop: PropSpec, event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.trim() === '' ? NaN : Number(input.value);
    if (Number.isFinite(value)) this.write(obj, prop.key, value);
    // The value may have been clamped, or stayed the same; show what the project holds.
    input.value = String(this.selected()?.props[prop.key] ?? '');
  }

  protected setBool(obj: PlacedObject, prop: PropSpec, event: Event): void {
    this.write(obj, prop.key, (event.target as HTMLInputElement).checked);
  }

  protected setChoice(obj: PlacedObject, prop: PropSpec, event: Event): void {
    this.write(obj, prop.key, (event.target as HTMLSelectElement).value);
  }

  protected setImage(obj: PlacedObject, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const level = this.store.levelIndex();
    this.store.change((p) => setObjectAsset(p, level, obj.id, value === '' ? null : value));
  }

  protected remove(obj: PlacedObject): void {
    const level = this.store.levelIndex();
    this.store.change((p) => deleteObject(p, level, obj.id));
  }

  private write(obj: PlacedObject, key: string, value: unknown): void {
    const level = this.store.levelIndex();
    this.store.change((p) => setProp(p, level, obj.id, key, value));
  }
}
