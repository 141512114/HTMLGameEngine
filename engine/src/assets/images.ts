import type { Animation, AssetRef, ProjectFile } from '../format/types';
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

/**
 * Browser only. Key = AssetRef.id. Always tolerant: a picture that fails to load is left out of
 * the map (and named in a warning), so one broken asset never takes the others down.
 * `decode` is replaceable for tests.
 */
export async function loadImages(
  project: ProjectFile,
  resolveFile: (file: string) => string,
  decode: (src: string) => Promise<HTMLImageElement> = loadImage,
): Promise<Map<string, ImageAsset>> {
  const sheets = new Map<string, Promise<HTMLImageElement>>();
  const sheetImage = (file: string): Promise<HTMLImageElement> => {
    let p = sheets.get(file);
    if (!p) sheets.set(file, (p = decode(resolveFile(file))));
    return p;
  };
  const loadAsset = async (a: AssetRef): Promise<[string, ImageAsset] | null> => {
    if (a.kind === 'image') {
      const image = await decode(a.dataUrl);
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
  };
  const entries = await Promise.all(
    project.assets.map(async (a) => {
      try {
        return await loadAsset(a);
      } catch (err) {
        console.warn(`Skipping asset "${a.id}": its picture could not be loaded`, err);
        return null;
      }
    }),
  );
  return new Map(entries.filter((e): e is [string, ImageAsset] => e !== null));
}
