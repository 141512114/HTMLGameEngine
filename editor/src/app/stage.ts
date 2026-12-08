import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import {
  BLOCK_SPECS,
  createCanvas2dRenderer,
  drawLevelView,
  t,
  type Level,
  type PropValue,
} from '@hge/engine';
import { BLOCK_MIME, draggedTypeHint, isBlockDrag, isPlaceable, type PlaceableType } from './drag';
import { TextPipe } from './i18n';
import { Images } from './images';
import { moveObject, paint, placeObject } from './model/doc';
import {
  clampToLevel,
  objectAt,
  overlayScale,
  pointToLevel,
  snapToTile,
  widthInTiles,
} from './model/geometry';
import { Store, type Zoom } from './store';

interface Cell {
  tx: number;
  ty: number;
}

/** What the overlay shows on top of the level, in level pixels. */
type Preview =
  | { kind: 'none' }
  | { kind: 'box'; x: number; y: number; widthTiles: number }
  | { kind: 'cells'; cells: Cell[]; erase: boolean };

/** A pointer drag in progress; it becomes one undo step when the pointer is released. */
type Gesture =
  | {
      kind: 'move';
      id: string;
      start: { x: number; y: number };
      from: { x: number; y: number };
      widthTiles: number;
      to: { x: number; y: number } | null;
    }
  | { kind: 'paint'; cells: Map<string, Cell>; last: Cell; erase: boolean };

// Canvas needs literal colors; these mirror the tokens in styles.css.
const GRID = 'rgba(67, 74, 95, 0.22)'; // --ink
const SELECTION = '#2eb082'; // --grass
const PREVIEW = '#434a5f'; // --ink
const PAINT_FILL = 'rgba(46, 176, 130, 0.45)'; // --grass
const ERASE_FILL = 'rgba(203, 129, 94, 0.5)'; // --dirt
/** Pointer travel (CSS px) before a press on an object becomes a move. */
const MOVE_THRESHOLD = 4;

const ZOOMS: readonly Zoom[] = [1, 2, 3, 4];

function defaultWidth(type: PlaceableType): number {
  const props: Record<string, PropValue> = Object.fromEntries(
    BLOCK_SPECS[type].props.map((s) => [s.key, s.default]),
  );
  return widthInTiles({ type, props });
}

/** All cells on the straight line between two cells, so fast strokes leave no gaps. */
function cellsBetween(a: Cell, b: Cell): Cell[] {
  const steps = Math.max(Math.abs(b.tx - a.tx), Math.abs(b.ty - a.ty));
  const cells: Cell[] = [];
  for (let i = 1; i <= steps; i++) {
    cells.push({
      tx: Math.round(a.tx + ((b.tx - a.tx) * i) / steps),
      ty: Math.round(a.ty + ((b.ty - a.ty) * i) / steps),
    });
  }
  return cells;
}

/**
 * The level being edited. The level canvas has the level's size in game pixels and is
 * enlarged by CSS; the overlay canvas on top has device pixels for crisp grid lines,
 * the selection and previews.
 */
@Component({
  selector: 'app-stage',
  imports: [TextPipe],
  host: { role: 'region', '[attr.aria-label]': 'label' },
  template: `
    <div class="scroller">
      <div
        class="sheet"
        [style.width.px]="size().width * zoom()"
        [style.height.px]="size().height * zoom()"
      >
        <canvas #levelCanvas class="level"></canvas>
        <canvas
          #overlay
          class="overlay"
          [class.overlay--brush]="store.tool() !== 'select'"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp()"
          (pointercancel)="cancelGesture()"
          (lostpointercapture)="cancelGesture()"
          (dragover)="onDragOver($event)"
          (dragleave)="clearPreview()"
          (drop)="onDrop($event)"
        ></canvas>
      </div>
    </div>
    <div class="view" role="toolbar" [attr.aria-label]="'editor.view' | t">
      @for (z of zooms; track z) {
        <button
          type="button"
          class="button button--small"
          [attr.aria-pressed]="zoom() === z"
          [attr.aria-label]="'editor.zoomLabel' | t: { n: z }"
          (click)="store.setZoom(z)"
        >
          {{ 'editor.zoomLevel' | t: { n: z } }}
        </button>
      }
      <button
        type="button"
        class="button button--small"
        [attr.aria-pressed]="store.grid()"
        (click)="store.setGrid(!store.grid())"
      >
        {{ 'editor.grid' | t }}
      </button>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-rows: minmax(0, 1fr) auto;
      min-height: 0;
      border: var(--border);
      border-radius: var(--radius);
      background: var(--sky);
      overflow: hidden;
    }
    .scroller {
      display: grid;
      min-height: 0;
      overflow: auto;
      padding: var(--space-4);
    }
    .sheet {
      position: relative;
      margin: auto;
      outline: var(--border);
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      image-rendering: pixelated;
    }
    .overlay {
      touch-action: none;
    }
    .overlay--brush {
      cursor: crosshair;
    }
    .view {
      display: flex;
      justify-content: flex-end;
      padding: var(--space-2) var(--space-3) var(--space-3);
      border-top: var(--border);
      background: var(--paper);
      gap: var(--space-1);
    }
  `,
})
export class Stage {
  protected readonly store = inject(Store);
  private readonly images = inject(Images);
  protected readonly label = t('editor.stage');
  protected readonly zooms = ZOOMS;
  protected readonly zoom = this.store.zoom;

  private readonly levelCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('levelCanvas');
  private readonly overlay = viewChild.required<ElementRef<HTMLCanvasElement>>('overlay');

  private readonly level = computed<Level | undefined>(
    () => this.store.project().levels[this.store.levelIndex()],
  );
  private readonly tileSize = computed(() => this.store.project().settings.tileSize);
  protected readonly size = computed(() => {
    const level = this.level();
    const ts = this.tileSize();
    return { width: (level?.widthTiles ?? 0) * ts, height: (level?.heightTiles ?? 0) * ts };
  });

  private readonly preview = signal<Preview>({ kind: 'none' });
  private gesture: Gesture | null = null;

  constructor() {
    effect(() => this.drawLevel());
    effect(() => this.drawOverlay());
  }

  protected onPointerDown(event: PointerEvent): void {
    const level = this.level();
    if (event.button !== 0 || !level) return;
    event.preventDefault();
    this.overlay().nativeElement.setPointerCapture(event.pointerId);
    const point = this.pointOf(event);

    if (this.store.tool() === 'select') {
      const hit = objectAt(level, point.x, point.y, this.tileSize());
      this.store.select(hit?.id ?? null);
      if (hit) {
        this.gesture = {
          kind: 'move',
          id: hit.id,
          start: point,
          from: { x: hit.x, y: hit.y },
          widthTiles: widthInTiles(hit),
          to: null,
        };
      }
      return;
    }

    const cell = this.cellOf(point);
    this.gesture = {
      kind: 'paint',
      cells: new Map(),
      last: cell,
      erase: this.store.tool() === 'erase',
    };
    this.addCells([cell]);
  }

  protected onPointerMove(event: PointerEvent): void {
    const g = this.gesture;
    if (!g) return;
    // The button was released where no pointerup reached us; end the gesture as if it had.
    if (event.buttons === 0) {
      this.onPointerUp();
      return;
    }
    const point = this.pointOf(event);

    if (g.kind === 'paint') {
      const cell = this.cellOf(point);
      if (cell.tx === g.last.tx && cell.ty === g.last.ty) return;
      this.addCells(cellsBetween(g.last, cell));
      g.last = cell;
      return;
    }

    const dx = point.x - g.start.x;
    const dy = point.y - g.start.y;
    if (!g.to && Math.hypot(dx, dy) * this.zoom() < MOVE_THRESHOLD) return;
    // Round to the nearest cell instead of flooring, so the object follows the pointer evenly.
    const half = this.tileSize() / 2;
    const to = this.cellBox(g.from.x + dx + half, g.from.y + dy + half, g.widthTiles);
    if (g.to?.x === to.x && g.to.y === to.y) return;
    g.to = to;
    this.showBox(to, g.widthTiles);
  }

  protected onPointerUp(): void {
    const g = this.gesture;
    this.cancelGesture();
    if (!g) return;
    const index = this.store.levelIndex();
    if (g.kind === 'move') {
      // A click without movement only selects.
      const to = g.to;
      if (to) this.store.change((p) => moveObject(p, index, g.id, to.x, to.y));
      return;
    }
    const tile = g.erase ? null : this.store.paintTile();
    const cells = [...g.cells.values()];
    this.store.change((p) => paint(p, index, cells, tile));
  }

  protected cancelGesture(): void {
    this.gesture = null;
    this.clearPreview();
  }

  protected clearPreview(): void {
    this.preview.set({ kind: 'none' });
  }

  protected onDragOver(event: DragEvent): void {
    const data = event.dataTransfer;
    if (!data || !isBlockDrag(data)) return;
    event.preventDefault();
    data.dropEffect = 'copy';
    const type = draggedTypeHint(data);
    const widthTiles = type ? defaultWidth(type) : 1;
    const point = this.pointOf(event);
    this.showBox(this.cellBox(point.x, point.y, widthTiles), widthTiles);
  }

  /** Shows the dashed box; redraws only when it lands on another cell. */
  private showBox(at: { x: number; y: number }, widthTiles: number): void {
    const p = this.preview();
    if (p.kind === 'box' && p.x === at.x && p.y === at.y && p.widthTiles === widthTiles) return;
    this.preview.set({ kind: 'box', ...at, widthTiles });
  }

  protected onDrop(event: DragEvent): void {
    this.clearPreview();
    const data = event.dataTransfer;
    if (!data || !isBlockDrag(data)) return;
    event.preventDefault();
    const type = data.getData(BLOCK_MIME);
    if (!isPlaceable(type)) return;
    const point = this.pointOf(event);
    const placed = placeObject(
      this.store.project(),
      this.store.levelIndex(),
      type,
      point.x,
      point.y,
    );
    this.store.change(() => placed.project);
    this.store.select(placed.id);
    this.store.setTool('select');
  }

  private pointOf(event: MouseEvent): { x: number; y: number } {
    const rect = this.overlay().nativeElement.getBoundingClientRect();
    return pointToLevel(event.clientX - rect.left, event.clientY - rect.top, this.zoom());
  }

  private cellOf(point: { x: number; y: number }): Cell {
    const ts = this.tileSize();
    return { tx: Math.floor(point.x / ts), ty: Math.floor(point.y / ts) };
  }

  /** Top-left of the cell under a level pixel, kept inside the level. */
  private cellBox(x: number, y: number, widthTiles: number): { x: number; y: number } {
    const level = this.level();
    const ts = this.tileSize();
    const snapped = snapToTile(x, y, ts);
    return level ? clampToLevel(snapped.x, snapped.y, level, ts, widthTiles) : snapped;
  }

  private addCells(cells: Cell[]): void {
    const g = this.gesture;
    const level = this.level();
    if (g?.kind !== 'paint' || !level) return;
    for (const c of cells) {
      if (c.tx < 0 || c.ty < 0 || c.tx >= level.widthTiles || c.ty >= level.heightTiles) continue;
      g.cells.set(`${c.tx},${c.ty}`, c);
    }
    this.preview.set({ kind: 'cells', cells: [...g.cells.values()], erase: g.erase });
  }

  private drawLevel(): void {
    const canvas = this.levelCanvas().nativeElement;
    const project = this.store.project();
    const index = this.store.levelIndex();
    const images = this.images.project();
    const { width, height } = this.size();
    if (width === 0 || !canvas.getContext('2d')) return;
    const renderer = createCanvas2dRenderer(canvas, width, height, { fit: 'none' });
    drawLevelView(renderer, project, index, images);
  }

  private drawOverlay(): void {
    const canvas = this.overlay().nativeElement;
    const level = this.level();
    const ts = this.tileSize();
    const { width, height } = this.size();
    const scale = overlayScale(width, height, this.zoom(), window.devicePixelRatio || 1);
    const grid = this.store.grid();
    const selectionId = this.store.selection();
    const preview = this.preview();

    const ctx = canvas.getContext('2d');
    if (!ctx || !level) return;
    // Assigning the size reallocates the canvas, even with the same value.
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Device pixel edge of a level coordinate; +0.5 centres a 1 px line on the pixel.
    const px = (v: number): number => Math.round(v * scale);
    const lineWidth = Math.max(1, Math.round(scale / 2));

    if (grid) {
      ctx.beginPath();
      for (let tx = 0; tx <= level.widthTiles; tx++) {
        const x = px(tx * ts) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
      }
      for (let ty = 0; ty <= level.heightTiles; ty++) {
        const y = px(ty * ts) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
      }
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const box = (x: number, y: number, widthTiles: number, color: string, dashed: boolean) => {
      const inset = lineWidth / 2;
      ctx.setLineDash(dashed ? [lineWidth * 3, lineWidth * 2] : []);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(
        px(x) + inset,
        px(y) + inset,
        px(x + widthTiles * ts) - px(x) - lineWidth,
        px(y + ts) - px(y) - lineWidth,
      );
      ctx.setLineDash([]);
    };

    const selected = level.objects.find((o) => o.id === selectionId);
    if (selected) box(selected.x, selected.y, widthInTiles(selected), SELECTION, false);

    if (preview.kind === 'box') {
      box(preview.x, preview.y, preview.widthTiles, PREVIEW, true);
    } else if (preview.kind === 'cells') {
      ctx.fillStyle = preview.erase ? ERASE_FILL : PAINT_FILL;
      for (const c of preview.cells) {
        const x = px(c.tx * ts);
        const y = px(c.ty * ts);
        ctx.fillRect(x, y, px((c.tx + 1) * ts) - x, px((c.ty + 1) * ts) - y);
      }
    }
  }
}
