/** Small, dependency-free statistics. Everything here is pure and repeatable. */

export function mean(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

export function quantile(values: number[], share: number): number {
  const sorted = [...values].sort((left, right) => left - right);
  const position = (sorted.length - 1) * share;
  const low = Math.floor(position);
  const high = Math.ceil(position);
  return sorted[low] + (sorted[high] - sorted[low]) * (position - low);
}

export function median(values: number[]): number {
  return quantile(values, 0.5);
}

function dot(left: number[], right: number[]): number {
  let total = 0;
  for (let index = 0; index < left.length; index += 1) {
    total += left[index] * right[index];
  }
  return total;
}

/** Orthonormal columns spanning an intercept plus the controls (Gram-Schmidt). */
export function controlBasis(controls: number[][], length: number): number[][] {
  const basis: number[][] = [];
  for (const column of [new Array<number>(length).fill(1), ...controls]) {
    const rest = residual(column, basis);
    const size = Math.sqrt(dot(rest, rest));
    // A control that repeats another adds nothing and would divide by zero.
    if (size > 1e-8 * Math.sqrt(length)) {
      basis.push(rest.map((value) => value / size));
    }
  }
  return basis;
}

/** What is left of a column once the basis has explained all it can. */
export function residual(column: number[], basis: number[][]): number[] {
  const rest = [...column];
  for (const direction of basis) {
    const share = dot(rest, direction);
    for (let index = 0; index < rest.length; index += 1) {
      rest[index] -= share * direction[index];
    }
  }
  return rest;
}

export interface Contrast {
  /** Adjusted outcome above the cut minus adjusted outcome at or below it. */
  effect: number;
  /** Effect divided by its naive standard error. Only used to rank and compare. */
  score: number;
}

/**
 * Difference between two groups after removing the controls. `outcomeRest` must already
 * be free of the basis, which is what makes the shortcuts below exact.
 */
export function contrast(
  isHigh: number[],
  outcomeRest: number[],
  basis: number[][],
): Contrast | null {
  let spread = dot(isHigh, isHigh);
  for (const direction of basis) {
    spread -= dot(isHigh, direction) ** 2;
  }
  if (spread < 1e-6 * isHigh.length) {
    return null;
  }
  const effect = dot(isHigh, outcomeRest) / spread;
  const freedom = isHigh.length - basis.length - 1;
  const leftover = dot(outcomeRest, outcomeRest) - effect * effect * spread;
  const error = Math.sqrt(Math.max(leftover, 1e-12) / freedom / spread);
  return { effect, score: effect / error };
}

export function correlation(left: number[], right: number[]): number {
  const leftRest = residual(left, controlBasis([], left.length));
  const rightRest = residual(right, controlBasis([], right.length));
  const size = Math.sqrt(dot(leftRest, leftRest) * dot(rightRest, rightRest));
  return size === 0 ? 0 : dot(leftRest, rightRest) / size;
}

/** Repeatable random numbers between 0 and 1 (mulberry32). */
export function seededRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Benjamini-Hochberg: the false-discovery rate at which each result would pass. */
export function falseDiscoveryRates(pValues: number[]): number[] {
  const order = pValues
    .map((value, index) => ({ value, index }))
    .sort((left, right) => right.value - left.value);
  const rates = new Array<number>(pValues.length);
  let lowest = 1;
  order.forEach(({ value, index }, position) => {
    const rank = pValues.length - position;
    lowest = Math.min(lowest, (value * pValues.length) / rank);
    rates[index] = lowest;
  });
  return rates;
}
