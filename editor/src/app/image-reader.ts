import { Injectable } from '@angular/core';

export interface ReadImage {
  dataUrl: string;
  width: number;
  height: number;
}

/** Reads a chosen file into a data URL plus its pixel size; rejects when it is no picture. */
@Injectable({ providedIn: 'root' })
export class ImageReader {
  async read(file: File): Promise<ReadImage> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(reader.error ?? new Error('Could not read the file'));
      reader.readAsDataURL(file);
    });
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    return { dataUrl, width: img.naturalWidth, height: img.naturalHeight };
  }
}
