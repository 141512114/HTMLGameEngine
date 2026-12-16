import type { ImageAsset } from '../assets/images';
import type { GameSession } from '../game/session';
import { t } from '../i18n/de';
import type { Level, ProjectFile } from '../format/types';
import type { Entity } from '../world/entity';
import { World } from '../world/world';
import { computeCamera } from './camera';
import type { Renderer } from './renderer';

const SKY = '#d7f1f1';
const HIDDEN_ALPHA = 0.4; // hidden objects on the editor stage

/** Mirror the sprite when the entity looks the other way than the art does. */
export function isMirrored(facing: 1 | -1, facesLeft: boolean): boolean {
  return facesLeft ? facing === 1 : facing === -1;
}

function frameAt(img: ImageAsset, anim: string, timeSeconds: number): number {
  const a =
    img.animations[anim] ??
    (anim === 'fall' ? img.animations['jump'] : undefined) ??
    img.animations['idle'];
  if (!a || a.frames.length === 0) return 0;
  return a.frames[Math.floor(timeSeconds * a.fps) % a.frames.length] ?? 0;
}

/**
 * Sprites are drawn bottom-centered on the entity's hitbox: character sprites (24 px) are larger than the
 * hitbox (about 0.7 x 0.9 tile), so they overhang to the sides and top instead of being squeezed.
 * Coins are centered on the hitbox; platforms repeat their tile across the full width.
 */
function drawEntity(
  r: Renderer,
  e: Entity,
  img: ImageAsset,
  camX: number,
  camY: number,
  time: number,
): void {
  const frame = frameAt(img, e.anim, time);
  if (e.type === 'platform') {
    const n = Math.max(1, Math.round(e.w / img.frameWidth));
    for (let i = 0; i < n; i++)
      r.drawFrame(img, frame, e.x + i * img.frameWidth - camX, e.y - camY, false);
    return;
  }
  const x = e.x + e.w / 2 - img.frameWidth / 2 - camX;
  const y =
    (e.type === 'coin' ? e.y + e.h / 2 - img.frameHeight / 2 : e.y + e.h - img.frameHeight) - camY;
  r.drawFrame(img, frame, x, y, isMirrored(e.facing, img.facesLeft));
}

/** Background, back decoration, tiles, entities and front decoration; no clearing, no HUD. */
export function drawWorld(
  r: Renderer,
  world: World,
  level: Level,
  images: Map<string, ImageAsset>,
  cam: { x: number; y: number },
  timeSeconds: number,
  view: { width: number; height: number } = world.settings,
  showHidden = false,
): void {
  const { width, height } = view;
  const ts = world.tilemap.tileSize;
  const camX = Math.round(cam.x);
  const camY = Math.round(cam.y);

  // Background: repeated horizontally with parallax, bottom-aligned.
  const bg = level.background ? images.get(level.background) : undefined;
  if (bg) {
    const frame = frameAt(bg, 'idle', 0);
    const offset = -Math.floor((camX * 0.5) % bg.frameWidth);
    for (let x = offset - bg.frameWidth; x < width; x += bg.frameWidth)
      r.drawFrame(bg, frame, x, height - bg.frameHeight, false);
  }

  const layerOf = new Map<string, string>();
  for (const o of level.objects)
    if (o.type === 'deco') layerOf.set(o.id, String(o.props['layer'] ?? 'back'));
  const drawEntities = (pick: (e: Entity) => boolean): void => {
    for (const e of world.entities) {
      const img = images.get(e.asset);
      if (!img || e.removed || !pick(e) || (e.hidden && !showHidden)) continue;
      r.setAlpha(e.hidden ? HIDDEN_ALPHA : 1);
      drawEntity(r, e, img, camX, camY, timeSeconds);
      r.setAlpha(1);
    }
  };
  const isDeco = (e: Entity): boolean => e.type === 'deco';
  const isFront = (e: Entity): boolean => layerOf.get(e.id) === 'front';

  drawEntities((e) => isDeco(e) && !isFront(e));

  const { widthTiles, heightTiles, tiles } = level;
  const x0 = Math.max(0, Math.floor(camX / ts));
  const x1 = Math.min(widthTiles - 1, Math.floor((camX + width) / ts));
  const y0 = Math.max(0, Math.floor(camY / ts));
  const y1 = Math.min(heightTiles - 1, Math.floor((camY + height) / ts));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const id = tiles[ty * widthTiles + tx];
      const img = id ? images.get(id) : undefined;
      if (img)
        r.drawFrame(img, frameAt(img, 'idle', timeSeconds), tx * ts - camX, ty * ts - camY, false);
    }
  }

  drawEntities((e) => !isDeco(e) && e !== world.player);
  drawEntities((e) => e === world.player);
  drawEntities((e) => isDeco(e) && isFront(e));
}

/** Rough glyph width of `bold 10px monospace`. */
const TEXT_CHAR_WIDTH = 6;

export function drawSession(
  r: Renderer,
  s: GameSession,
  images: Map<string, ImageAsset>,
  timeSeconds: number,
): void {
  const { world } = s;
  const { width, height } = world.settings;
  r.begin(SKY);
  const cam = world.player
    ? computeCamera(world.player, width, height, world.tilemap.widthPx, world.tilemap.heightPx)
    : { x: 0, y: 0 };
  drawWorld(r, world, world.level, images, cam, timeSeconds);

  r.text(t('hud.score', { n: s.score }), 6, 4, 'left');
  r.text(t('hud.lives', { n: s.lives }), 6, 16, 'left');

  if (s.screen === 'playing' && s.text) {
    const w = s.text.length * TEXT_CHAR_WIDTH + 8;
    r.fillRect(width / 2 - w / 2, 36, w, 16, 'rgba(0,0,0,0.55)');
    r.text(s.text, width / 2, 40, 'center');
  }

  if (s.screen !== 'playing') {
    r.fillRect(0, 0, width, height, 'rgba(0,0,0,0.55)');
    const cx = width / 2;
    if (s.screen === 'no-player') {
      r.text(t('game.noPlayer'), cx, height / 2 - 5, 'center');
    } else {
      r.text(t(s.screen === 'won' ? 'game.won' : 'game.over'), cx, height / 2 - 14, 'center');
      r.text(t('game.restartHint'), cx, height / 2 + 4, 'center');
    }
  }
  r.end();
}

/** Draws a whole level at scale 1 (camera 0/0, canvas = level size); no HUD, no simulation step. */
export function drawLevelView(
  r: Renderer,
  project: ProjectFile,
  levelIndex: number,
  images: Map<string, ImageAsset>,
): void {
  const world = new World(project, levelIndex);
  const view = { width: world.tilemap.widthPx, height: world.tilemap.heightPx };
  r.begin(SKY);
  drawWorld(r, world, world.level, images, { x: 0, y: 0 }, 0, view, true);
  r.end();
}
