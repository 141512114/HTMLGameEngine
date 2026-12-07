import { BUILTIN_SOUNDS } from '../assets/manifest';
import type { SoundName } from '../world/world';

/** Sound effects. The AudioContext is created lazily on the first play() (after a user gesture); never throws. */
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
      p = fetch(this.resolveFile(BUILTIN_SOUNDS[name]))
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => null);
      this.buffers.set(name, p);
    }
    return p;
  }
}
