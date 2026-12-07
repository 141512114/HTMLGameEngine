import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createDemoProject, DEMO_BUILTIN_IDS } from '../../examples/demo';
import { BLOCK_SPECS } from '../../src/blocks/specs';
import {
  BUILTIN_ASSETS,
  BUILTIN_SHEETS,
  BUILTIN_SOUNDS,
  TILE_SIZE,
} from '../../src/assets/manifest';
import { usedFiles } from '../../src/assets/images';
import { createEmptyProject } from '../../src/format/load';

const DIR = new URL('../../assets/builtin/', import.meta.url);

function pngSize(file: string): { w: number; h: number } {
  const b = readFileSync(new URL(file, DIR));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

describe('builtin manifest', () => {
  it('defines every default block asset and demo asset', () => {
    for (const spec of Object.values(BLOCK_SPECS))
      expect(BUILTIN_ASSETS[spec.defaultAsset], spec.defaultAsset).toBeDefined();
    for (const id of DEMO_BUILTIN_IDS) expect(BUILTIN_ASSETS[id], id).toBeDefined();
  });

  it('has all files on disk', () => {
    for (const s of Object.values(BUILTIN_SHEETS))
      expect(existsSync(new URL(s.file, DIR)), s.file).toBe(true);
    for (const f of Object.values(BUILTIN_SOUNDS))
      expect(existsSync(new URL(f, DIR)), f).toBe(true);
  });

  it('keeps all animation frames inside the sheet', () => {
    for (const [id, a] of Object.entries(BUILTIN_ASSETS)) {
      const sheet = BUILTIN_SHEETS[a.sheet];
      expect(sheet, id).toBeDefined();
      if (!sheet) continue;
      const { w, h } = pngSize(sheet.file);
      const count = Math.floor(w / sheet.frameWidth) * Math.floor(h / sheet.frameHeight);
      expect(a.animations['idle'], `${id} idle`).toBeDefined();
      for (const anim of Object.values(a.animations)) {
        expect(anim.fps).toBeGreaterThan(0);
        for (const f of anim.frames) expect(f >= 0 && f < count, `${id} frame ${f}`).toBe(true);
      }
    }
  });

  it('uses the tile sheet frame size as TILE_SIZE', () => {
    expect(TILE_SIZE).toBe(BUILTIN_SHEETS['tiles']?.frameWidth);
    expect(createDemoProject().settings.tileSize).toBe(TILE_SIZE);
  });

  it('usedFiles lists tile sheet, character sheet and sounds', () => {
    const files = usedFiles(createDemoProject());
    expect(files).toContain(BUILTIN_SHEETS['tiles']?.file);
    expect(files).toContain(BUILTIN_SHEETS['characters']?.file);
    for (const f of Object.values(BUILTIN_SOUNDS)) expect(files).toContain(f);
  });

  it('an empty project with a player uses the characters sheet via builtin defaults', () => {
    const project = createEmptyProject('x');
    project.levels[0]!.objects.push({
      id: 'p1',
      type: 'player',
      x: 0,
      y: 0,
      props: {},
    });
    const id = BLOCK_SPECS.player.defaultAsset;
    expect(project.assets.some((a) => a.id === id)).toBe(true);
    expect(usedFiles(project)).toContain(BUILTIN_SHEETS['characters']?.file);
  });
});
