import { InjectionToken } from '@angular/core';

/** Hands a file to the browser's download; tests replace it. */
export interface Downloader {
  save(blob: Blob, name: string): void;
}

export const DOWNLOADER = new InjectionToken<Downloader>('DOWNLOADER', {
  providedIn: 'root',
  factory: () => ({
    save(blob, name) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      // The click starts the download synchronously enough; free the blob afterwards.
      setTimeout(() => URL.revokeObjectURL(url));
    },
  }),
});
