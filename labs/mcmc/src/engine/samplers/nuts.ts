import { energy, isDivergent, leapfrogStep, type PhasePoint } from '../leapfrog';
import { logSumExp } from '../mathUtils';
import type { KernelInput, Node, Transition, Vec2 } from '../types';

export function isUTurn(qMinus: Vec2, pMinus: Vec2, qPlus: Vec2, pPlus: Vec2, invMass: Vec2) {
  const dx = (qPlus[0] - qMinus[0]) * invMass[0];
  const dy = (qPlus[1] - qMinus[1]) * invMass[1];
  return dx * pMinus[0] + dy * pMinus[1] < 0 || dx * pPlus[0] + dy * pPlus[1] < 0;
}
interface Tree {
  minus: PhasePoint;
  plus: PhasePoint;
  candidate: PhasePoint;
  logWeight: number;
  sumAccept: number;
  count: number;
  stop: boolean;
  divergence?: Vec2;
  pair?: [Vec2, Vec2];
  maxError: number;
}
export function nuts(input: KernelInput): Transition {
  const { q, target, rng, epsilon, config, invMass } = input;
  const p: Vec2 = [rng.normal() / Math.sqrt(invMass[0]), rng.normal() / Math.sqrt(invMass[1])];
  const origin = { q, p };
  const h0 = energy(target, origin, invMass);
  const forward: Node[] = [];
  const backward: Node[] = [];
  let order = 0;
  function buildTree(edge: PhasePoint, direction: number, depth: number, level: number): Tree {
    if (depth === 0) {
      const leaf = leapfrogStep(edge.q, edge.p, target.gradLogp, direction * epsilon, invMass);
      const h = energy(target, leaf, invMass);
      const error = h - h0;
      const divergent = isDivergent(h, h0);
      (direction > 0 ? forward : backward).push({ q: leaf.q, depth: level, order: ++order });
      return {
        minus: leaf,
        plus: leaf,
        candidate: leaf,
        logWeight: divergent ? -Infinity : -error,
        sumAccept: divergent ? 0 : Math.exp(Math.min(0, -error)),
        count: 1,
        stop: divergent,
        divergence: divergent ? leaf.q : undefined,
        maxError: error,
      };
    }
    const first = buildTree(edge, direction, depth - 1, level);
    if (first.stop) {
      return first;
    }
    const second = buildTree(direction > 0 ? first.plus : first.minus, direction, depth - 1, level);
    const minus = direction > 0 ? first.minus : second.minus;
    const plus = direction > 0 ? second.plus : first.plus;
    const logWeight = logSumExp(first.logWeight, second.logWeight);
    const candidate =
      rng.uniform() < Math.exp(second.logWeight - logWeight) ? second.candidate : first.candidate;
    const turn = !second.stop && isUTurn(minus.q, minus.p, plus.q, plus.p, invMass);
    return {
      minus,
      plus,
      candidate,
      logWeight,
      sumAccept: first.sumAccept + second.sumAccept,
      count: first.count + second.count,
      stop: second.stop || turn,
      divergence: second.divergence,
      pair: second.pair ?? (turn ? [minus.q, plus.q] : undefined),
      maxError: Math.max(first.maxError, second.maxError),
    };
  }
  let minus = origin;
  let plus = origin;
  let selected = origin;
  let logWeight = 0;
  let count = 0;
  let sumAccept = 0;
  let treeDepth = 0;
  let maxError = -Infinity;
  let divergentPoint: Vec2 | undefined;
  let uTurnPair: [Vec2, Vec2] | undefined;
  for (let depth = 0; depth < config.maxTreeDepth; depth++) {
    const dir = rng.uniform() < 0.5 ? -1 : 1;
    const sub = buildTree(dir < 0 ? minus : plus, dir, depth, depth);
    if (dir < 0) {
      minus = sub.minus;
    } else {
      plus = sub.plus;
    }
    if (!sub.stop && rng.uniform() < Math.min(1, Math.exp(sub.logWeight - logWeight))) {
      selected = sub.candidate;
    }
    logWeight = logSumExp(logWeight, sub.logWeight);
    count += sub.count;
    sumAccept += sub.sumAccept;
    treeDepth++;
    maxError = Math.max(maxError, sub.maxError);
    divergentPoint = sub.divergence;
    uTurnPair = sub.pair;
    if (sub.stop) {
      break;
    }
    if (isUTurn(minus.q, minus.p, plus.q, plus.p, invMass)) {
      uTurnPair = [minus.q, plus.q];
      break;
    }
  }
  return {
    q: selected.q,
    accepted: selected !== origin,
    acceptProb: sumAccept / count,
    energy: h0,
    energyError: energy(target, selected, invMass) - h0,
    maxEnergyError: maxError,
    divergent: divergentPoint !== undefined,
    divergentPoint,
    treeDepth,
    leapfrogSteps: count,
    geometry: {
      kind: 'nuts',
      origin: q,
      selected: selected.q,
      forward,
      backward,
      treeDepth,
      uTurnPair,
      divergentPoint,
    },
  };
}
