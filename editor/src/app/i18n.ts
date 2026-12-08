import { Pipe, PipeTransform } from '@angular/core';
import { t, type TextKey } from '@hge/engine';

/** Looks up a German UI text by key; all texts live in the engine's `de.ts`. */
@Pipe({ name: 't' })
export class TextPipe implements PipeTransform {
  transform(key: TextKey, vars?: Record<string, string | number>): string {
    return t(key, vars);
  }
}
