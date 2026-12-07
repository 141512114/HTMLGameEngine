import type { Tilemap } from './tilemap';

export interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
}
export interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay: boolean;
}
export interface MoveResult {
  hitLeft: boolean;
  hitRight: boolean;
  hitTop: boolean;
  onGround: boolean;
  groundSolid: Solid | null;
}

const EPS = 1e-6;
const GROUND_PROBE = 1;

/** Moves axis by axis (x, then y); mutates body.x/y and zeroes vx on a horizontal hit, vy on a vertical hit. */
export function moveAndCollide(
  body: Body,
  dx: number,
  dy: number,
  map: Tilemap,
  solids: readonly Solid[],
): MoveResult {
  const res: MoveResult = {
    hitLeft: false,
    hitRight: false,
    hitTop: false,
    onGround: false,
    groundSolid: null,
  };
  const ts = map.tileSize;
  const maxStep = ts / 2;

  const nx = Math.ceil(Math.abs(dx) / maxStep);
  for (let i = 0; i < nx; i++) {
    const s = dx / nx;
    body.x += s;
    let x = body.x;
    for (const [bx0, bx1] of blockersX(body, map, solids)) {
      if (s > 0) x = Math.min(x, bx0 - body.w);
      else x = Math.max(x, bx1);
    }
    if (x !== body.x) {
      body.x = x;
      body.vx = 0;
      if (s > 0) res.hitRight = true;
      else res.hitLeft = true;
      break;
    }
  }

  const ny = Math.ceil(Math.abs(dy) / maxStep);
  for (let i = 0; i < ny; i++) {
    const s = dy / ny;
    const prevBottom = body.y + body.h;
    body.y += s;
    if (s > 0) {
      let top = Infinity;
      let ground: Solid | null = null;
      for (const b of blockersY(body, map, solids, prevBottom)) {
        if (b.top < top) {
          top = b.top;
          ground = b.solid;
        } else if (b.top === top && b.solid) ground = b.solid;
      }
      if (top !== Infinity && body.y + body.h > top) {
        body.y = top - body.h;
        body.vy = 0;
        res.onGround = true;
        res.groundSolid = ground;
        break;
      }
    } else {
      let bottom = -Infinity;
      for (const b of blockersY(body, map, solids, Infinity, true))
        bottom = Math.max(bottom, b.bottom);
      if (bottom > body.y) {
        body.y = bottom;
        body.vy = 0;
        res.hitTop = true;
        break;
      }
    }
  }

  // Resting exactly on a surface: probe just below so standing still stays grounded.
  if (!res.onGround && dy === 0) {
    const probe = { ...body, y: body.y + GROUND_PROBE };
    const prevBottom = body.y + body.h;
    let ground: Solid | null = null;
    let found = false;
    for (const b of blockersY(probe, map, solids, prevBottom)) {
      found = true;
      if (b.solid) ground = b.solid;
    }
    if (found) {
      res.onGround = true;
      res.groundSolid = ground;
    }
  }
  return res;
}

interface Blocker {
  top: number;
  bottom: number;
  solid: Solid | null;
}

function overlaps(a: Body, x: number, y: number, w: number, h: number): boolean {
  return a.x + a.w > x + EPS && a.x < x + w - EPS && a.y + a.h > y + EPS && a.y < y + h - EPS;
}

function tileRange(lo: number, hi: number, ts: number): [number, number] {
  return [Math.floor((lo + EPS) / ts), Math.floor((hi - EPS) / ts)];
}

/** Horizontal blockers as [left, right] pairs. */
function blockersX(body: Body, map: Tilemap, solids: readonly Solid[]): [number, number][] {
  const ts = map.tileSize;
  const out: [number, number][] = [];
  const [tx0, tx1] = tileRange(body.x, body.x + body.w, ts);
  const [ty0, ty1] = tileRange(body.y, body.y + body.h, ts);
  for (let ty = ty0; ty <= ty1; ty++)
    for (let tx = tx0; tx <= tx1; tx++)
      if (map.isSolidAt(tx, ty)) out.push([tx * ts, (tx + 1) * ts]);
  for (const s of solids)
    if (!s.oneWay && overlaps(body, s.x, s.y, s.w, s.h)) out.push([s.x, s.x + s.w]);
  return out;
}

/** Vertical blockers; one-way solids only count when falling and the body was above them (prevBottom). */
function blockersY(
  body: Body,
  map: Tilemap,
  solids: readonly Solid[],
  prevBottom: number,
  up = false,
): Blocker[] {
  const ts = map.tileSize;
  const out: Blocker[] = [];
  const [tx0, tx1] = tileRange(body.x, body.x + body.w, ts);
  const [ty0, ty1] = tileRange(body.y, body.y + body.h, ts);
  for (let ty = ty0; ty <= ty1; ty++)
    for (let tx = tx0; tx <= tx1; tx++)
      if (map.isSolidAt(tx, ty)) out.push({ top: ty * ts, bottom: (ty + 1) * ts, solid: null });
  for (const s of solids) {
    if (s.oneWay && (up || prevBottom > s.y + EPS)) continue;
    if (overlaps(body, s.x, s.y, s.w, s.h)) out.push({ top: s.y, bottom: s.y + s.h, solid: s });
  }
  return out;
}
