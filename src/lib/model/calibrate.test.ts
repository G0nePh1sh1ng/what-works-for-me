import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze } from "./analyze";
import { buildHistories } from "./history";
import { SIM_EXERCISES, simulateLifter, type Truth } from "./simulate";

/** Set CALIBRATE (lifters per case) and CALIBRATE_OUT (a folder) to redo the method page table. */
const RUNS = Number(process.env.CALIBRATE ?? 0);
const NOTHING: Truth = { setsEffect: 0, setsCut: 14, restEffect: 0, restCut: 3 };

const CASES = [
  { weeks: 104, truth: NOTHING },
  { weeks: 104, truth: { ...NOTHING, setsEffect: -1.5, restEffect: 1.5 } },
  { weeks: 104, truth: { ...NOTHING, setsEffect: -3, restEffect: 3 } },
  { weeks: 52, truth: { ...NOTHING, setsEffect: -3, restEffect: 3 } },
];

function run(count: number, weeks: number, truth: Truth, offset: number) {
  const tally = {
    anyClear: 0,
    anyHint: 0,
    clear: 0,
    tested: 0,
    wrong: 0,
    sets: 0,
    rest: 0,
    setsHint: 0,
    restHint: 0,
    cover: 0,
    coverN: 0,
    foundEffect: 0,
    foundN: 0,
  };
  for (let index = 0; index < count; index += 1) {
    const { workouts } = simulateLifter(offset + index, weeks, 20816, truth);
    const reports = analyze(buildHistories(workouts, SIM_EXERCISES, "UTC"));
    const all = reports.flatMap((report) =>
      report.findings.map((finding) => ({ ...finding, lift: report.history.id })),
    );
    const isReal = (entry: (typeof all)[number]) =>
      (entry.lift === "79D0BB3A" && entry.lever === "sets" && truth.setsEffect !== 0) ||
      (entry.lift === "D04AC939" && entry.lever === "rest" && truth.restEffect !== 0);
    const clear = all.filter((entry) => entry.verdict === "clear");
    tally.anyClear += clear.length > 0 ? 1 : 0;
    tally.anyHint += all.some((entry) => entry.verdict === "hint") ? 1 : 0;
    tally.clear += clear.length;
    tally.tested += all.filter((entry) => entry.test.status === "tested").length;
    tally.wrong += clear.filter((entry) => !isReal(entry)).length;
    for (const entry of all.filter(isReal)) {
      const key = entry.lever as "sets" | "rest";
      tally[key] += entry.verdict === "clear" ? 1 : 0;
      tally[`${key}Hint`] += entry.verdict === "hint" ? 1 : 0;
      if (entry.test.status === "tested") {
        const real = key === "sets" ? truth.setsEffect : truth.restEffect;
        if (entry.verdict === "clear") {
          tally.coverN += 1;
          tally.cover += entry.test.low <= real && entry.test.high >= real ? 1 : 0;
          tally.foundEffect += entry.test.effect / real;
          tally.foundN += 1;
        }
      }
    }
  }
  const share = (value: number, of = count) =>
    of ? Math.round((value / of) * 1000) / 10 : null;
  return {
    weeks,
    truth: `${truth.setsEffect}/${truth.restEffect}`,
    "lifters with a clear finding %": share(tally.anyClear),
    "with a hint %": share(tally.anyHint),
    "wrong among clear %": share(tally.wrong, tally.clear),
    "sets clear %": share(tally.sets),
    "sets hint %": share(tally.setsHint),
    "rest clear %": share(tally.rest),
    "rest hint %": share(tally.restHint),
    "range holds truth %": share(tally.cover, tally.coverN),
    "size vs truth": tally.foundN
      ? Math.round((tally.foundEffect / tally.foundN) * 100) / 100
      : null,
    tested: tally.tested / count,
  };
}

describe("calibration on made-up lifters", () => {
  it.runIf(RUNS > 0).each(CASES.map((entry, index) => ({ ...entry, index })))(
    "measures case $index",
    { timeout: 300_000 },
    ({ weeks, truth, index }) => {
      const row = run(RUNS, weeks, truth, 1 + index * 10_000);
      writeFileSync(
        `${process.env.CALIBRATE_OUT}/case-${index}.json`,
        JSON.stringify(row, null, 1),
      );
    },
  );

  it("rarely finds patterns that are not there", { timeout: 60_000 }, () => {
    const result = run(25, 104, NOTHING, 500);
    expect(result["lifters with a clear finding %"]).toBeLessThanOrEqual(24);
  });
});
