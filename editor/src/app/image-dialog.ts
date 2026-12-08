import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { t, type TextKey } from '@hge/engine';
import { TextPipe } from './i18n';
import { ImageReader } from './image-reader';
import { addImage, uniqueId } from './model/doc';
import { buildImageAsset, checkImage, frameGrid } from './model/images';
import { Store } from './store';

type Pose = 'idle' | 'run' | 'jump';
type Kind = 'single' | 'sheet';

const POSES: readonly { pose: Pose; label: TextKey }[] = [
  { pose: 'idle', label: 'editor.imagePoseIdle' },
  { pose: 'run', label: 'editor.imagePoseRun' },
  { pose: 'jump', label: 'editor.imagePoseJump' },
];
const EMPTY: Record<Pose, number[]> = { idle: [], run: [], jump: [] };

/** Modal for adding an own PNG: preview, frame size, frames per pose, facing. */
@Component({
  selector: 'app-image-dialog',
  imports: [TextPipe],
  templateUrl: './image-dialog.html',
  styleUrl: './image-dialog.css',
})
export class ImageDialog {
  private readonly store = inject(Store);
  private readonly reader = inject(ImageReader);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('file');
  private reads = 0;

  protected readonly poses = POSES;
  protected readonly dataUrl = signal<string | null>(null);
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly fileError = signal<TextKey | null>(null);
  protected readonly name = signal('');
  protected readonly kind = signal<Kind>('single');
  protected readonly frameWidth = signal(0);
  protected readonly frameHeight = signal(0);
  protected readonly activePose = signal<Pose>('idle');
  protected readonly picked = signal<Record<Pose, number[]>>(EMPTY);
  protected readonly facesLeft = signal(false);

  protected readonly grid = computed(() => {
    const { width, height } = this.size();
    return this.kind() === 'single'
      ? { columns: 1, rows: 1 }
      : frameGrid(width, height, this.frameWidth(), this.frameHeight());
  });
  protected readonly error = computed<TextKey | null>(() => {
    if (this.fileError()) return this.fileError();
    if (this.dataUrl() !== null && !this.grid()) return 'editor.imageGridMismatch';
    return null;
  });
  protected readonly canSave = computed(
    () => this.dataUrl() !== null && this.error() === null && this.name().trim() !== '',
  );
  protected readonly cells = computed(() => {
    const grid = this.grid();
    return grid ? Array.from({ length: grid.columns * grid.rows }, (_, i) => i) : [];
  });
  /** Whole-number zoom so the small pictures stay crisp but still fit the dialog. */
  protected readonly scale = computed(() => {
    const { width, height } = this.size();
    return Math.max(1, Math.min(8, Math.floor(Math.min(480 / width, 240 / height))));
  });

  open(): void {
    this.reads++;
    this.dataUrl.set(null);
    this.fileError.set(null);
    this.name.set('');
    this.kind.set('single');
    this.activePose.set('idle');
    this.picked.set(EMPTY);
    this.facesLeft.set(false);
    // Clear the chosen file, or picking the same file again would fire no change event.
    this.fileInput().nativeElement.value = '';
    const el = this.dialog().nativeElement;
    if (el.open) return;
    // jsdom has no showModal; the attribute is enough there.
    if (typeof el.showModal === 'function') el.showModal();
    else el.setAttribute('open', '');
  }

  protected close(): void {
    const el = this.dialog().nativeElement;
    if (typeof el.close === 'function') el.close();
    else el.removeAttribute('open');
  }

  protected async onFile(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const run = ++this.reads;
    let read: Awaited<ReturnType<ImageReader['read']>> | null = null;
    try {
      read = await this.reader.read(file);
    } catch {
      // Not a picture: checkImage turns this into a message.
    }
    if (run !== this.reads) return;
    const check = checkImage(file, read ? { width: read.width, height: read.height } : null);
    if (!check.ok || !read) {
      this.dataUrl.set(null);
      this.fileError.set(check.ok ? 'editor.imageUnreadable' : check.reason);
      return;
    }
    this.fileError.set(null);
    this.size.set({ width: read.width, height: read.height });
    this.frameWidth.set(read.height);
    this.frameHeight.set(read.height);
    this.name.set(file.name.replace(/\.[^.]*$/, ''));
    this.kind.set('single');
    this.picked.set(EMPTY);
    this.dataUrl.set(read.dataUrl);
  }

  protected setKind(kind: Kind): void {
    this.kind.set(kind);
    this.picked.set(EMPTY);
  }

  protected setFrameSize(axis: 'width' | 'height', event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    (axis === 'width' ? this.frameWidth : this.frameHeight).set(value);
    this.picked.set(EMPTY);
  }

  protected toggle(index: number): void {
    const pose = this.activePose();
    const current = this.picked()[pose];
    const next = current.includes(index) ? current.filter((i) => i !== index) : [...current, index];
    this.picked.set({ ...this.picked(), [pose]: next });
  }

  protected poseLabelsOf(index: number): string {
    return POSES.filter((p) => this.picked()[p.pose].includes(index))
      .map((p) => t(p.label))
      .join(', ');
  }

  protected cellStyle(index: number): Record<string, string> {
    const { width, height } = this.size();
    const columns = this.grid()?.columns ?? 1;
    const fw = this.kind() === 'single' ? width : this.frameWidth();
    const fh = this.kind() === 'single' ? height : this.frameHeight();
    const s = this.scale();
    return {
      width: `${fw * s}px`,
      height: `${fh * s}px`,
      'background-image': `url("${this.dataUrl()}")`,
      'background-size': `${width * s}px ${height * s}px`,
      'background-position': `-${(index % columns) * fw * s}px -${Math.floor(index / columns) * fh * s}px`,
    };
  }

  protected save(): void {
    const dataUrl = this.dataUrl();
    if (!dataUrl || !this.canSave()) return;
    const { width, height } = this.size();
    const single = this.kind() === 'single';
    const picked = this.picked();
    this.store.change((p) =>
      addImage(
        p,
        buildImageAsset({
          id: uniqueId(
            'img',
            p.assets.map((a) => a.id),
          ),
          name: this.name().trim(),
          dataUrl,
          frameWidth: single ? width : this.frameWidth(),
          frameHeight: single ? height : this.frameHeight(),
          idle: single ? [] : picked.idle,
          run: single ? [] : picked.run,
          jump: single ? [] : picked.jump,
          facesLeft: this.facesLeft(),
        }),
      ),
    );
    this.close();
  }
}
