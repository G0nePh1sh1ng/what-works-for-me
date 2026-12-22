import { describe, expect, it } from "vitest";
import { calculateVolumeKg, countSetsPerMuscle, estimateOneRepMax } from "./metrics";

describe("estimateOneRepMax", () => {
  it("uses the Epley estimate for a working set", () => {
    expect(estimateOneRepMax(100, 5)).toBeCloseTo(116.6667, 3);
  });

  it("returns the lifted weight for one rep", () => {
    expect(estimateOneRepMax(80, 1)).toBe(80);
  });

  it("rejects invalid weights and rep counts", () => {
    expect(estimateOneRepMax(0, 5)).toBeNull();
    expect(estimateOneRepMax(80, 0)).toBeNull();
    expect(estimateOneRepMax(80, 2.5)).toBeNull();
  });
});

describe("calculateVolumeKg", () => {
  it("counts loaded working sets and excludes warmups or incomplete sets", () => {
    expect(
      calculateVolumeKg([
        {
          muscles: ["chest"],
          sets: [
            { type: "warmup", weightKg: 20, reps: 10 },
            { type: "normal", weightKg: 60, reps: 8 },
            { type: "failure", weightKg: null, reps: 4 },
            { type: "dropset", weightKg: 40, reps: 6 },
          ],
        },
      ]),
    ).toBe(720);
  });

  it("returns zero for no exercises", () => {
    expect(calculateVolumeKg([])).toBe(0);
  });
});

describe("countSetsPerMuscle", () => {
  it("counts working sets once per distinct muscle on an exercise", () => {
    expect(
      countSetsPerMuscle([
        {
          muscles: ["Chest", "triceps", "chest"],
          sets: [
            { type: "warmup", weightKg: 20, reps: 10 },
            { type: "normal", weightKg: 60, reps: 8 },
            { type: "normal", weightKg: 60, reps: 6 },
          ],
        },
      ]),
    ).toEqual([
      { muscle: "chest", sets: 2 },
      { muscle: "triceps", sets: 2 },
    ]);
  });
});
