import { LCG_INCREMENT, LCG_MULTIPLIER, UINT32_RANGE } from "./randomConstants";

export class SeededRandom {
  private seed: number;

  public constructor(seed: number) {
    this.seed = seed;
  }

  public next(): number {
    this.seed = (this.seed * LCG_MULTIPLIER + LCG_INCREMENT) >>> 0;

    return this.seed / UINT32_RANGE;
  }

  public nextInt(maxExclusive: number): number {
    return Math.floor(this.next() * maxExclusive);
  }

  public pick<T>(items: readonly T[]): T {
    return items[this.nextInt(items.length)];
  }

  public getSeed(): number {
    return this.seed;
  }
}
