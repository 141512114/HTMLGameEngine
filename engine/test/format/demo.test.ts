import { describe, expect, it } from 'vitest';
import { createDemoProject } from '../../examples/demo';

describe('createDemoProject', () => {
  const project = createDemoProject();
  const ts = project.settings.tileSize;

  for (const level of project.levels) {
    describe(level.name, () => {
      it('has exactly one player', () => {
        expect(level.objects.filter((o) => o.type === 'player')).toHaveLength(1);
      });

      it('keeps every object inside the level, on the tile grid (pixel coordinates)', () => {
        for (const o of level.objects) {
          expect(o.x, o.id).toBeGreaterThanOrEqual(0);
          expect(o.y, o.id).toBeGreaterThanOrEqual(0);
          expect(o.x + ts, o.id).toBeLessThanOrEqual(level.widthTiles * ts);
          expect(o.y + ts, o.id).toBeLessThanOrEqual(level.heightTiles * ts);
          // Guards against tile coordinates being used as pixels: small tile indices would pass the bounds above.
          expect(o.x % ts, o.id).toBe(0);
          expect(o.y % ts, o.id).toBe(0);
        }
      });
    });
  }
});
