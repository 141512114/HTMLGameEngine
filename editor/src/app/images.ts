import {
  computed,
  effect,
  inject,
  Injectable,
  InjectionToken,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import {
  BUILTIN_ASSETS,
  createEmptyProject,
  loadImages,
  type ImageAsset,
  type ProjectFile,
} from '@hge/engine';
import { Store } from './store';

/** The builtin Kenney sheets are served next to the editor (`public/builtin`). */
export function resolveFile(file: string): string {
  return `builtin/${file}`;
}

/** First frame of the still pose, as shown on the stage and in the library. */
export function firstFrame(img: ImageAsset): number {
  return (img.animations['idle'] ?? Object.values(img.animations)[0])?.frames[0] ?? 0;
}

/** The engine's picture loader; tests replace it. */
export const LOAD_IMAGES = new InjectionToken<typeof loadImages>('LOAD_IMAGES', {
  providedIn: 'root',
  factory: () => loadImages,
});

async function load(
  loader: typeof loadImages,
  project: ProjectFile,
): Promise<Map<string, ImageAsset>> {
  try {
    return await loader(project, resolveFile);
  } catch {
    // One picture that cannot be decoded leaves all pictures out: the stage then shows only
    // the sky. Uploads are checked before they enter the project, so this should not happen;
    // in tests (no image decoding) it is the normal case.
    return new Map();
  }
}

/** Decoded pictures for the stage (project assets) and the library (all builtins). */
@Injectable({ providedIn: 'root' })
export class Images {
  private readonly store = inject(Store);
  private readonly loader = inject(LOAD_IMAGES);
  private readonly projectState = signal<Map<string, ImageAsset>>(new Map());
  private readonly builtinState = signal<Map<string, ImageAsset>>(new Map());
  private loads = 0;

  /** Key = AssetRef.id of the current project. */
  readonly project: Signal<Map<string, ImageAsset>> = this.projectState.asReadonly();
  /** Key = builtin id, independent of the project. */
  readonly builtin: Signal<Map<string, ImageAsset>> = this.builtinState.asReadonly();

  // Reload only when an asset's identity changes, not on every edit. The same ids can come
  // back with different pictures (open file, restore), hence the cheap content fingerprint.
  private readonly assetKey = computed(() =>
    this.store
      .project()
      .assets.map((a) =>
        a.kind === 'builtin'
          ? `${a.id}:${a.builtinId}`
          : `${a.id}:${a.dataUrl.length}:${a.dataUrl.slice(-32)}:${a.frameWidth}x${a.frameHeight}`,
      )
      .join('\n'),
  );

  constructor() {
    const all: ProjectFile = {
      ...createEmptyProject(''),
      assets: Object.keys(BUILTIN_ASSETS).map((id) => ({ id, kind: 'builtin', builtinId: id })),
    };
    void load(this.loader, all).then((map) => this.builtinState.set(map));

    effect(() => {
      this.assetKey();
      const project = untracked(() => this.store.project());
      const run = ++this.loads;
      void load(this.loader, project).then((map) => {
        if (run === this.loads) this.projectState.set(map);
      });
    });
  }
}
