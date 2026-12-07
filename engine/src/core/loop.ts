export const STEP = 1 / 60;

const EPSILON = 1e-9;

/** Fixed-timestep accumulator: converts variable frame times into whole simulation steps. */
export class FixedLoop {
  private accumulator = 0;

  constructor(
    private readonly step: () => void,
    private readonly maxFrameSeconds = 0.25,
  ) {}

  /** Advances by `seconds` of real time and returns the number of steps run. */
  advance(seconds: number): number {
    if (!(seconds > 0)) return 0;
    this.accumulator += Math.min(seconds, this.maxFrameSeconds);
    let steps = 0;
    while (this.accumulator >= STEP - EPSILON) {
      this.accumulator -= STEP;
      this.step();
      steps++;
    }
    if (this.accumulator < 0) this.accumulator = 0;
    return steps;
  }
}
