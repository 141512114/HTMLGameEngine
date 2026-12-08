import { Component, computed, inject } from '@angular/core';
import { BLOCK_SPECS, BUILTIN_ASSETS, t, type TextKey } from '@hge/engine';
import { isPlaceable, writeBlockDrag, type PlaceableType } from './drag';
import { TextPipe } from './i18n';
import { Images } from './images';
import { ImageDialog } from './image-dialog';
import { Store } from './store';
import { Thumbnail } from './thumbnail';

const TILE_LABELS: Record<string, TextKey> = { grass: 'tile.grass', dirt: 'tile.dirt' };

/** The building blocks to drag onto the stage, the ground brush and the eraser. */
@Component({
  selector: 'app-library',
  imports: [TextPipe, Thumbnail, ImageDialog],
  host: { class: 'panel', role: 'region', 'aria-labelledby': 'library-title' },
  template: `
    <h2 class="panel__title" id="library-title">{{ 'editor.library' | t }}</h2>
    <p class="hint">{{ 'editor.libraryHint' | t }}</p>
    <ul class="blocks">
      @for (spec of blocks; track spec.type) {
        <li class="block" draggable="true" (dragstart)="onDragStart($event, spec.type)">
          <app-thumbnail class="pic" [image]="images.builtin().get(spec.defaultAsset)" />
          {{ spec.label | t }}
        </li>
      }
    </ul>

    <h3 class="section">{{ 'block.ground' | t }}</h3>
    <p class="hint">{{ 'editor.groundHint' | t }}</p>
    <div class="tools" role="toolbar" [attr.aria-label]="'block.ground' | t">
      <button
        type="button"
        class="button tool"
        [attr.aria-pressed]="store.tool() === 'select'"
        [attr.aria-label]="'editor.selectTool' | t"
        [title]="'editor.selectTool' | t"
        (click)="store.setTool('select')"
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M5 2.5v14l3.6-3.4 2.6 5.4 2.4-1.2-2.6-5.3H16z"
            fill="currentColor"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      @for (tile of tiles; track tile.id) {
        <button
          type="button"
          class="button tool"
          [attr.aria-pressed]="store.tool() === 'paint' && store.paintTile() === tile.id"
          [attr.aria-label]="'editor.paintTile' | t: { name: tile.label }"
          [title]="'editor.paintTile' | t: { name: tile.label }"
          (click)="store.setPaintTile(tile.id)"
        >
          <app-thumbnail class="tile" [image]="images.builtin().get(tile.id)" />
        </button>
      }
      <button
        type="button"
        class="button tool"
        [attr.aria-pressed]="store.tool() === 'erase'"
        [attr.aria-label]="'editor.eraser' | t"
        [title]="'editor.eraser' | t"
        (click)="store.setTool('erase')"
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="m11 3.5 5.5 5.5-7 7H5.5L3 13.5zM7 7.5l5.5 5.5M9.5 16H17"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>

    <h3 class="section">{{ 'editor.myImages' | t }}</h3>
    <button type="button" class="button add" (click)="imageDialog.open()">
      {{ 'editor.imageAdd' | t }}
    </button>
    <app-image-dialog #imageDialog />
    @if (ownImages().length > 0) {
      <ul class="own">
        @for (image of ownImages(); track image.id) {
          <li>
            <app-thumbnail class="pic" [image]="images.project().get(image.id)" />
            {{ image.name }}
          </li>
        }
      </ul>
      <p class="hint">{{ 'editor.myImagesHint' | t }}</p>
    }
  `,
  styles: `
    :host {
      overflow-y: auto;
    }
    ul {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      padding: var(--space-1);
      border: 2px solid var(--line);
      border-radius: var(--radius);
      font-weight: 600;
      text-align: center;
    }
    .block {
      border-color: var(--ink);
      box-shadow: var(--ledge);
      cursor: grab;
    }
    .block:hover {
      background: var(--sky-pale);
    }
    .pic {
      width: 32px;
      height: 32px;
    }
    .section {
      margin: var(--space-2) 0 0;
      color: var(--dirt-dark);
      font-size: var(--text-m);
    }
    .tools {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1);
    }
    .tool {
      justify-content: center;
      width: var(--target);
      padding: 0;
    }
    .add {
      justify-content: center;
    }
    .tile {
      width: 27px;
      height: 27px;
    }
  `,
})
export class Library {
  protected readonly store = inject(Store);
  protected readonly images = inject(Images);

  protected readonly blocks = Object.values(BLOCK_SPECS).flatMap((s) =>
    isPlaceable(s.type) ? [{ ...s, type: s.type }] : [],
  );
  protected readonly tiles = Object.entries(BUILTIN_ASSETS)
    .filter(([, a]) => a.category === 'tile')
    .map(([id]) => ({ id, label: t(TILE_LABELS[id] ?? 'block.ground') }));
  protected readonly ownImages = computed(() =>
    this.store.project().assets.filter((a) => a.kind === 'image'),
  );

  protected onDragStart(event: DragEvent, type: PlaceableType): void {
    if (event.dataTransfer) writeBlockDrag(event.dataTransfer, type);
  }
}
