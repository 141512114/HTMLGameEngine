function axis(target: number, size: number, view: number, level: number): number {
  if (level <= view) return 0;
  return Math.min(level - view, Math.max(0, target - view / 2 + size / 2));
}

/** Centers the view on the target, clamped to the level; a level smaller than the view gives 0. */
export function computeCamera(
  target: { x: number; y: number; w: number; h: number },
  viewW: number,
  viewH: number,
  levelW: number,
  levelH: number,
): { x: number; y: number } {
  return { x: axis(target.x, target.w, viewW, levelW), y: axis(target.y, target.h, viewH, levelH) };
}
