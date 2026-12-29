import { analyze } from "./model/analyze";
import { explain, type Report } from "./model/explain";
import { buildHistories } from "./model/history";
import { SIM_EXERCISES, simulateLifter, type Truth } from "./model/simulate";

export const SAMPLE_WEEKS = 104;
/**
 * Picked, not typical: both hidden patterns are found, and one of them asks for a change.
 * The sample page says so.
 */
const SAMPLE_SEED = 89;
const SAMPLE_LAST_DAY = Date.UTC(2026, 11, 28) / 86_400_000;

export const SAMPLE_TRUTH: Truth = {
  setsEffect: -3,
  setsCut: 14,
  restEffect: 2.5,
  restCut: 3,
};

let report: Report | undefined;

/** A made-up lifter with two real patterns hidden in two years of noisy training. */
export function getSampleReport(): Report {
  report ??= explain(
    analyze(
      buildHistories(
        simulateLifter(SAMPLE_SEED, SAMPLE_WEEKS, SAMPLE_LAST_DAY, SAMPLE_TRUTH)
          .workouts,
        SIM_EXERCISES,
        "UTC",
      ),
    ),
  );
  return report;
}
