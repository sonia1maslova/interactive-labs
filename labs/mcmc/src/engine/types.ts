import type { SeededRng } from './rng';

export type Vec2 = [number, number];
export type Axis = 0 | 1;
export type TargetId =
  | 'correlated_gaussian'
  | 'rosenbrock'
  | 'bimodal_mixture'
  | 'neals_funnel'
  | 'bayesian_regression';
export type SamplerId = 'rwmh' | 'gibbs' | 'hmc' | 'nuts';
export type PresetId = 'canyon' | 'explosion' | 'funnel' | 'bimodal' | 'regression';
export type Speed = 'slow' | 'medium' | 'fast';
export interface Point {
  x: number;
  y: number;
}
export interface Bounds2D {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}
export interface TargetParams {
  rho: number;
  curvature: number;
  modes: 2 | 3;
  separation: number;
  parameterization: 'cp' | 'ncp';
  viewSpace: 'original' | 'sampling';
  points: Point[];
}
export interface TargetDistribution {
  id: TargetId;
  nameZh: string;
  nameEn: string;
  paramLabels: [string, string];
  bounds: Bounds2D;
  logp(q: Vec2): number;
  gradLogp(q: Vec2): Vec2;
  marginalPdfX(x: number): number;
  marginalPdfY(y: number): number;
  sampleConditional(axis: Axis, current: Vec2, rng: SeededRng): number;
  initialPoint(chain: number, rng: SeededRng): Vec2;
  toOriginalSpace?(q: Vec2): Vec2;
}
export interface Config extends TargetParams {
  target: TargetId;
  sampler: SamplerId;
  epsilon: number;
  steps: number;
  maxTreeDepth: number;
  adaptStepSize: boolean;
  adaptMassMatrix: boolean;
  targetAccept: number;
  chains: number;
  warmup: number;
  seed: number;
  speed: Speed;
  initialBurst: number;
}
export type Node = { q: Vec2; depth: number; order: number };
export type Geometry =
  | { kind: 'rwmh'; from: Vec2; proposed: Vec2; accepted: boolean; sigma: Vec2 }
  | { kind: 'gibbs'; from: Vec2; corner: Vec2; to: Vec2 }
  | {
      kind: 'hmc';
      points: Vec2[];
      initialMomentum: Vec2;
      accepted: boolean;
      divergent: boolean;
      energyError: number;
    }
  | {
      kind: 'nuts';
      forward: Node[];
      backward: Node[];
      origin: Vec2;
      selected: Vec2;
      uTurnPair?: [Vec2, Vec2];
      divergentPoint?: Vec2;
      treeDepth: number;
    };
export interface Transition {
  q: Vec2;
  accepted: boolean;
  acceptProb: number;
  divergent: boolean;
  divergentPoint?: Vec2;
  energy?: number;
  energyError?: number;
  maxEnergyError?: number;
  treeDepth?: number;
  leapfrogSteps?: number;
  geometry: Geometry;
}
export interface StepRecord extends Transition {
  displayQ: Vec2;
  isWarmup: boolean;
}
export interface KernelInput {
  q: Vec2;
  target: TargetDistribution;
  config: Config;
  rng: SeededRng;
  epsilon: number;
  invMass: Vec2;
}
