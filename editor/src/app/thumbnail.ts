import { Component, effect, ElementRef, input, viewChild } from '@angular/core';
import type { ImageAsset } from '@hge/engine';
import { firstFrame } from './images';

/** The first frame of a picture, looking right and enlarged without blurring. */
@Component({
  selector: 'app-thumbnail',
  template: `<canvas #canvas></canvas>`,
  styles: `
    :host {
      display: block;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
      image-rendering: pixelated;
    }
  `,
})
export class Thumbnail {
  readonly image = input<ImageAsset | undefined>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    effect(() => {
      const img = this.image();
      const canvas = this.canvas().nativeElement;
      if (!img) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = img.frameWidth;
      canvas.height = img.frameHeight;
      const frame = firstFrame(img);
      // Look to the right, as figures do when a level starts.
      ctx.setTransform(img.facesLeft ? -1 : 1, 0, 0, 1, img.facesLeft ? img.frameWidth : 0, 0);
      ctx.drawImage(
        img.image,
        (frame % img.columns) * img.frameWidth,
        Math.floor(frame / img.columns) * img.frameHeight,
        img.frameWidth,
        img.frameHeight,
        0,
        0,
        img.frameWidth,
        img.frameHeight,
      );
    });
  }
}
