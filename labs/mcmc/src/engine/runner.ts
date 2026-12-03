import { DualAveraging, Welford } from './adaptation';
import { deriveChainSeed, SeededRng } from './rng';
import { stepChain } from './samplers';
import { makeTarget } from './targets';
import type { Config, StepRecord, TargetDistribution, Vec2 } from './types';

export interface ChainState {
  q: Vec2;
  rng: SeededRng;
  epsilon: number;
  invMass: Vec2;
  dual: DualAveraging;
  welford: Welford;
  records: StepRecord[];
}
export class Runner {
  readonly target: TargetDistribution;
  displayTarget: TargetDistribution;
  readonly chains: ChainState[];
  readonly config: Config;
  mapped: boolean;
  get iteration() {
    return this.chains[0].records.length;
  }
  constructor(config: Config, start?: Vec2) {
    this.config = { ...config };
    this.target = makeTarget(config.target, config);
    this.mapped =
      config.target === 'neals_funnel' &&
      config.parameterization === 'ncp' &&
      config.viewSpace === 'original';
    this.displayTarget = this.mapped
      ? makeTarget(config.target, { ...config, parameterization: 'cp' })
      : this.target;
    this.chains = Array.from({ length: config.chains }, (_, i) =>
      this.newChain(i, i === 0 ? start : undefined),
    );
  }
  private newChain(i: number, start?: Vec2): ChainState {
    const config = this.config;
    const rng = new SeededRng(deriveChainSeed(config.seed, i));
    const initial = this.target.initialPoint(i, rng);
    return {
      q: start ?? initial,
      rng,
      epsilon: config.epsilon,
      invMass: [1, 1],
      dual: new DualAveraging(config.epsilon),
      welford: new Welford(),
      records: [],
    };
  }
  restartFirst(start: Vec2) {
    this.chains[0] = this.newChain(0, start);
  }
  display = (q: Vec2): Vec2 => (this.mapped ? this.target.toOriginalSpace!(q) : q);
  setView(view: Config['viewSpace']) {
    this.config.viewSpace = view;
    this.mapped =
      this.config.target === 'neals_funnel' &&
      this.config.parameterization === 'ncp' &&
      view === 'original';
    this.displayTarget = this.mapped
      ? makeTarget('neals_funnel', { ...this.config, parameterization: 'cp' })
      : this.target;
    for (const chain of this.chains) {
      for (const record of chain.records) {
        record.displayQ = this.display(record.q);
      }
    }
  }
  sampling = (q: Vec2): Vec2 => (this.mapped ? [q[0] * Math.exp(-q[1] / 2), q[1]] : q);
  run(count: number) {
    const c = this.config;
    const gradient = c.sampler === 'nuts' || c.sampler === 'hmc';
    for (let k = 0; k < count; k++) {
      for (const chain of this.chains) {
        const t = chain.records.length + 1;
        const isWarmup = t <= c.warmup;
        const step = stepChain({
          q: chain.q,
          target: this.target,
          config: c,
          rng: chain.rng,
          epsilon: chain.epsilon,
          invMass: chain.invMass,
        });
        chain.q = step.q;
        chain.records.push({ ...step, isWarmup, displayQ: this.display(step.q) });
        if (!isWarmup || !gradient) {
          continue;
        }
        if (c.adaptStepSize) {
          chain.epsilon = chain.dual.update(step.acceptProb, c.targetAccept);
        }
        const end = Math.floor(0.85 * c.warmup);
        if (c.adaptMassMatrix && t >= Math.ceil(0.15 * c.warmup) && t <= end) {
          chain.welford.add(chain.q);
          if (t === end) {
            chain.invMass = chain.welford.metric();
            chain.dual = new DualAveraging(chain.epsilon);
          }
        }
        if (t === c.warmup && c.adaptStepSize) {
          chain.epsilon = chain.dual.finish();
        }
      }
    }
    return this;
  }
}
