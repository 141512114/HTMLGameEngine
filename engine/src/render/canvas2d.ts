import type { ImageAsset } from '../assets/images';
import type { Renderer } from './renderer';

/** Draws in game pixels; the canvas is scaled by an integer factor that fits the window, smoothing off. */
export function createCanvas2dRenderer(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): Renderer {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  return {
    begin(clearColor) {
      const scale = Math.max(
        1,
        Math.floor(Math.min(window.innerWidth / width, window.innerHeight / height)),
      );
      if (canvas.width !== width * scale || canvas.height !== height * scale) {
        canvas.width = width * scale;
        canvas.height = height * scale;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = clearColor;
      ctx.fillRect(0, 0, width, height);
    },
    drawFrame(img, frame, x, y, flipX) {
      const sx = (frame % img.columns) * img.frameWidth;
      const sy = Math.floor(frame / img.columns) * img.frameHeight;
      const dx = Math.round(x);
      const dy = Math.round(y);
      if (flipX) {
        ctx.save();
        ctx.translate(dx + img.frameWidth, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(
          img.image,
          sx,
          sy,
          img.frameWidth,
          img.frameHeight,
          0,
          0,
          img.frameWidth,
          img.frameHeight,
        );
        ctx.restore();
      } else {
        ctx.drawImage(
          img.image,
          sx,
          sy,
          img.frameWidth,
          img.frameHeight,
          dx,
          dy,
          img.frameWidth,
          img.frameHeight,
        );
      }
    },
    fillRect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    },
    text(s, x, y, align) {
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#000';
      ctx.fillText(s, Math.round(x) + 1, Math.round(y) + 1);
      ctx.fillStyle = '#fff';
      ctx.fillText(s, Math.round(x), Math.round(y));
    },
    end() {},
  };
}
