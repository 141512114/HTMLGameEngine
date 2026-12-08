import type { Animation, ProjectFile } from '../format/types';
import { BUILTIN_ASSETS, BUILTIN_SHEETS, BUILTIN_SOUNDS } from './manifest';

export interface ImageAsset {
  image: CanvasImageSource;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  animations: Record<string, Animation>;
  /** The art looks to the left, so it must be mirrored when the entity faces right. */
  facesLeft: boolean;
}

/** Builtin files the project needs: referenced sheets plus all sounds. */
export function usedFiles(project: ProjectFile): string[] {
  const files = new Set<string>();
  for (const a of project.assets) {
    if (a.kind !== 'builtin') continue;
    const sheet = BUILTIN_SHEETS[BUILTIN_ASSETS[a.builtinId]?.sheet ?? ''];
    if (sheet) files.add(sheet.file);
  }
  for (const f of Object.values(BUILTIN_SOUNDS)) files.add(f);
  return [...files];
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** Browser only. Key = AssetRef.id. */
export async function loadImages(
  project: ProjectFile,
  resolveFile: (file: string) => string,
): Promise<Map<string, ImageAsset>> {
  const sheets = new Map<string, Promise<HTMLImageElement>>();
  const sheetImage = (file: string): Promise<HTMLImageElement> => {
    let p = sheets.get(file);
    if (!p) sheets.set(file, (p = loadImage(resolveFile(file))));
    return p;
  };
  const entries = await Promise.all(
    project.assets.map(async (a): Promise<[string, ImageAsset] | null> => {
      if (a.kind === 'image') {
        const image = await loadImage(a.dataUrl);
        return [
          a.id,
          {
            image,
            frameWidth: a.frameWidth,
            frameHeight: a.frameHeight,
            columns: Math.max(1, Math.floor(image.width / a.frameWidth)),
            animations: a.animations,
            facesLeft: a.facesLeft ?? false,
          },
        ];
      }
      const def = BUILTIN_ASSETS[a.builtinId];
      const sheet = def && BUILTIN_SHEETS[def.sheet];
      if (!def || !sheet) return null;
      const image = await sheetImage(sheet.file);
      return [
        a.id,
        {
          image,
          frameWidth: sheet.frameWidth,
          frameHeight: sheet.frameHeight,
          columns: Math.max(1, Math.floor(image.width / sheet.frameWidth)),
          animations: def.animations,
          facesLeft: def.facesLeft ?? false,
        },
      ];
    }),
  );
  return new Map(entries.filter((e): e is [string, ImageAsset] => e !== null));
}
