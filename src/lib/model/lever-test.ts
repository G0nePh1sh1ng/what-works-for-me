import { contrast, controlBasis, quantile, residual, seededRandom } from "./stats";

/** One week or one session: how much of the lever, what followed, and the context. */
export interface Observation {
  lever: number;
  /**
   * The lever for the sessions this one is compared with. If they got the same treatment,
   * the comparison hides part of the effect, so they are taken into account.
   */
  around?: number[];
  outcome: number;
  controls: number[];
}

export interface LeverTestOptions {
  minObservations: number;
  minGroup: number;
  /** Neighbouring observations share data for this many steps. */
  overlap: number;
  /** Share of a true effect this comparison recovers, measured on made-up lifters. */
  recovers?: number;
  resamples?: number;
}

export type LeverTest =
  | { status: "too_little"; have: number; need: number }
  | { status: "no_variety"; typical: number }
  | {
      status: "tested";
      /** Splits the lever into "at or below" and "above". */
      cut: number;
      /** Outcome above the cut minus outcome at or below it. */
      effect: number;
      low: number;
      high: number;
      /** Chance of a split this strong when timing is shuffled. */
      pValue: number;
      countBelow: number;
      countAbove: number;
      /** Mean adjusted outcome on each side. */
      meanBelow: number;
      meanAbove: number;
      /**
       * Every observation as the comparison sees it, for plotting: the controls and the
       * neighbours' own treatment are taken out, so the dots agree with the two means.
       */
      points: Array<{ lever: number; outcome: number }>;
    };

const MAX_CUTS = 9;
const MIN_GROUP_SHARE = 0.2;

/**
 * Looks for the split of one lever that best separates good results from poor ones.
 *
 * Trying many splits will always find something, so the winner is judged against the
 * same search on data where the answer must be nothing: the lever's history is slid
 * along the calendar to every other position. Sliding keeps the natural runs in both
 * series, which plain shuffling would destroy.
 */
export function testLever(
  observations: Observation[],
  options: LeverTestOptions,
): LeverTest {
  const count = observations.length;
  if (count < options.minObservations) {
    return { status: "too_little", have: count, need: options.minObservations };
  }

  const lever = observations.map((entry) => entry.lever);
  const minGroup = Math.max(options.minGroup, Math.ceil(count * MIN_GROUP_SHARE));
  const cuts = candidateCuts(lever, minGroup);
  if (cuts.length === 0) {
    return { status: "no_variety", typical: quantile(lever, 0.5) };
  }

  const outcome = observations.map((entry) => entry.outcome);
  const controls = observations[0].controls.map((_, column) =>
    observations.map((entry) => entry.controls[column]),
  );
  const basis = controlBasis(controls, count);
  const rest = residual(outcome, basis);

  const designs = cuts.map((cut) => ({
    cut,
    group: observations.map((entry) => treatment(entry, cut)),
  }));
  const best = strongestSplit(designs, 0, rest, basis);
  if (!best) {
    return { status: "no_variety", typical: quantile(lever, 0.5) };
  }

  const slid: number[] = [];
  for (let slide = options.overlap; slide <= count - options.overlap; slide += 1) {
    const rival = strongestSplit(designs, slide, rest, basis);
    slid.push(Math.abs(rival?.score ?? 0));
  }

  const [low, high] = stretch(
    bootstrapRange(observations, best.cut, best.effect, options),
    options.recovers ?? 1,
  );
  const countAbove = lever.filter((value) => value > best.cut).length;
  const meanBelow = average(outcome) - (best.effect * countAbove) / count;
  const group = residual(
    observations.map((entry) => treatment(entry, best.cut)),
    basis,
  );
  return {
    status: "tested",
    cut: best.cut,
    effect: best.effect,
    low,
    high,
    pValue: chanceOf(Math.abs(best.score), slid),
    countBelow: count - countAbove,
    countAbove,
    meanBelow,
    meanAbove: meanBelow + best.effect,
    points: rest.map((value, index) => ({
      lever: lever[index],
      outcome:
        meanBelow +
        (lever[index] > best.cut ? best.effect : 0) +
        (value - best.effect * group[index]),
    })),
  };
}

/** The effect may really be larger than it looks, so only the end away from zero moves. */
function stretch([low, high]: [number, number], recovers: number): [number, number] {
  return [low < 0 ? low / recovers : low, high > 0 ? high / recovers : high];
}

/**
 * How often sliding the calendar gives a split at least this strong. Few positions exist,
 * so a plain count cannot go below about 1 in 100. Past that, a Gumbel curve (the usual
 * shape for "largest of several") fitted to the slid scores estimates the tail.
 */
export function chanceOf(score: number, slid: number[]): number {
  const counted =
    (slid.filter((entry) => entry >= score).length + 1) / (slid.length + 1);
  if (counted > 0.05) {
    return counted;
  }
  const center = average(slid);
  const spread = Math.sqrt(average(slid.map((entry) => (entry - center) ** 2)));
  const scale = (spread * Math.sqrt(6)) / Math.PI;
  const mode = center - 0.5772 * scale;
  const fitted = 1 - Math.exp(-Math.exp(-(score - mode) / scale));
  // Never claim more certainty than a tenfold stretch beyond what was counted.
  return Math.max(fitted, counted / 10, 1e-4);
}

function candidateCuts(lever: number[], minGroup: number): number[] {
  const values = [...new Set(lever)].sort((left, right) => left - right);
  const cuts = values.filter((value) => {
    const below = lever.filter((entry) => entry <= value).length;
    return below >= minGroup && lever.length - below >= minGroup;
  });
  if (cuts.length <= MAX_CUTS) {
    return cuts;
  }
  const step = (cuts.length - 1) / (MAX_CUTS - 1);
  return Array.from({ length: MAX_CUTS }, (_, index) => cuts[Math.round(index * step)]);
}

/** 1 above the cut and 0 below, less the same thing averaged over the neighbours. */
function treatment({ lever, around }: Observation, cut: number): number {
  const isHigh = (value: number) => (value > cut ? 1 : 0);
  return isHigh(lever) - (around?.length ? average(around.map(isHigh)) : 0);
}

interface Design {
  cut: number;
  group: number[];
}

function strongestSplit(
  designs: Design[],
  slide: number,
  rest: number[],
  basis: number[][],
): { cut: number; effect: number; score: number } | null {
  let best: { cut: number; effect: number; score: number } | null = null;
  for (const { cut, group } of designs) {
    const moved =
      slide === 0 ? group : [...group.slice(slide), ...group.slice(0, slide)];
    const result = contrast(moved, rest, basis);
    if (result && (!best || Math.abs(result.score) > Math.abs(best.score))) {
      best = { cut, ...result };
    }
  }
  return best;
}

/**
 * A 90% range from resampling whole stretches of the calendar, so weeks that share data
 * stay together.
 */
function bootstrapRange(
  observations: Observation[],
  cut: number,
  effect: number,
  { overlap, resamples = 600 }: LeverTestOptions,
): [number, number] {
  const random = seededRandom(observations.length * 7919 + Math.round(cut * 100));
  const count = observations.length;
  const block = Math.max(overlap * 2, 4);
  const group = observations.map((entry) => treatment(entry, cut));
  const outcome = observations.map((entry) => entry.outcome);
  const controls = observations[0].controls.map((_, column) =>
    observations.map((entry) => entry.controls[column]),
  );
  const effects: number[] = [];

  for (let round = 0; round < resamples; round += 1) {
    const picks: number[] = [];
    while (picks.length < count) {
      const start = Math.floor(random() * count);
      for (let step = 0; step < block && picks.length < count; step += 1) {
        picks.push((start + step) % count);
      }
    }
    const take = (column: number[]) => picks.map((index) => column[index]);
    const basis = controlBasis(controls.map(take), count);
    const result = contrast(take(group), residual(take(outcome), basis), basis);
    if (result) {
      effects.push(result.effect);
    }
  }
  if (effects.length < resamples / 2) {
    return [effect - Math.abs(effect) * 2, effect + Math.abs(effect) * 2];
  }
  return [quantile(effects, 0.05), quantile(effects, 0.95)];
}

function average(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}
