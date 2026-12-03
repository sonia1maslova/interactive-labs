export function deriveChainSeed(baseSeed: number, chainIndex: number) {
  let h = (baseSeed ^ Math.imul(chainIndex + 1, 0x9e3779b9)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export class SeededRng {
  private state: number;
  private spare: number | undefined;
  constructor(readonly seed: number) {
    this.state = seed >>> 0;
  }
  uniform() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let v = Math.imul(this.state ^ (this.state >>> 15), this.state | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return (((v ^ (v >>> 14)) >>> 0) + 0.5) / 4294967296;
  }
  normal(mean = 0, sd = 1) {
    if (this.spare !== undefined) {
      const z = this.spare;
      this.spare = undefined;
      return mean + sd * z;
    }
    const radius = Math.sqrt(-2 * Math.log(this.uniform()));
    const angle = 2 * Math.PI * this.uniform();
    this.spare = radius * Math.sin(angle);
    return mean + sd * radius * Math.cos(angle);
  }
  int(min: number, max: number) {
    return min + Math.floor(this.uniform() * (max - min + 1));
  }
  fork(salt: number) {
    return new SeededRng(deriveChainSeed(this.seed, salt));
  }
}
