import type { ImageAsset } from '../assets/images';

export interface Renderer {
  begin(clearColor: string): void;
  drawFrame(img: ImageAsset, frame: number, x: number, y: number, flipX: boolean): void;
  setAlpha(a: number): void;
  fillRect(x: number, y: number, w: number, h: number, color: string): void;
  text(s: string, x: number, y: number, align: 'left' | 'center'): void;
  /** Width of `s` in the font `text` draws with. */
  textWidth(s: string): number;
  end(): void;
}
