import { BUILTIN_SOUNDS } from '../assets/manifest';
import type { SoundName } from '../world/world';

/** Decodes a base64 `data:` URL to bytes; null for any other URL. */
export function dataUrlToArrayBuffer(url: string): ArrayBuffer | null {
  const m = /^data:[^,]*;base64,(.*)$/s.exec(url);
  if (!m) return null;
  const bin = atob(m[1] ?? '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

/** Sound effects. unlock() must run inside a user gesture (Safari); never throws. */
export class AudioPlayer {
  private ctx: AudioContext | null = null;
  private buffers = new Map<SoundName, Promise<AudioBuffer | null>>();
  private failed = false;

  constructor(private readonly resolveFile: (file: string) => string) {}

  play(name: SoundName): void {
    try {
      const ctx = this.context();
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
      void this.buffer(ctx, name)
        .then((buf) => {
          if (!buf) return;
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.start();
        })
        .catch(() => undefined);
    } catch {
      // audio is optional; never break the game loop
    }
  }

  /** Call synchronously from a keydown/pointerdown handler: creates and resumes the context. */
  unlock(): void {
    try {
      const ctx = this.context();
      if (!ctx) return;
      void ctx.resume().catch(() => undefined);
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      src.connect(ctx.destination);
      src.start();
    } catch {
      // audio is optional; never break the game
    }
  }

  stop(): void {
    const ctx = this.ctx;
    this.ctx = null;
    this.buffers.clear();
    if (ctx) void ctx.close().catch(() => undefined);
  }

  private context(): AudioContext | null {
    if (this.failed) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        this.failed = true;
        return null;
      }
    }
    return this.ctx;
  }

  private buffer(ctx: AudioContext, name: SoundName): Promise<AudioBuffer | null> {
    let p = this.buffers.get(name);
    if (!p) {
      const url = this.resolveFile(BUILTIN_SOUNDS[name]);
      const inline = dataUrlToArrayBuffer(url);
      p = (inline ? Promise.resolve(inline) : fetch(url).then((r) => r.arrayBuffer()))
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => null);
      this.buffers.set(name, p);
    }
    return p;
  }
}
