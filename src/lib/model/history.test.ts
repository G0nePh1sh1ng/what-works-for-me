import { describe, expect, it } from "vitest";
import type { HevySetType, HevyWorkout } from "@/lib/hevy/types";
import { buildHistories, estimateMax, localClock } from "./history";

const set = (weight_kg: number | null, reps: number, type: HevySetType = "normal") => ({
  type,
  weight_kg,
  reps,
});
const workout = (
  start_time: string,
  exercises: Array<[string, ReturnType<typeof set>[]]>,
): HevyWorkout => ({
  id: start_time,
  title: "Day",
  start_time,
  updated_at: start_time,
  exercises: exercises.map(([title, sets]) => ({
    title,
    exercise_template_id: title,
    sets,
  })),
});
const chest = new Map([
  ["Bench", { muscle: "chest" }],
  ["Fly", { muscle: "chest" }],
]);

describe("buildHistories", () => {
  it("uses the lifter's own calendar day", () => {
    const late = "2026-03-02T04:30:00Z";
    expect(localClock(late, "America/Los_Angeles")!.hour).toBe(20.5);
    expect(
      localClock(late, "UTC")!.day - localClock(late, "America/Los_Angeles")!.day,
    ).toBe(1);
    expect(localClock("nonsense", "UTC")).toBeNull();
  });

  it("ignores warmups, long sets and assisted lifts for strength", () => {
    const [bench, ...others] = buildHistories(
      [
        workout("2026-03-02T10:00:00Z", [
          ["Bench", [set(200, 1, "warmup"), set(100, 5), set(90, 20)]],
          ["Pull Up (Assisted)", [set(30, 8)]],
        ]),
      ],
      chest,
      "UTC",
    );
    expect(others).toEqual([]);
    expect(Math.exp(bench.sessions[0].strength)).toBeCloseTo(estimateMax(100, 5));
    expect(bench.sessions[0].sets).toBe(2);
  });

  it("counts sets and rest per muscle, not per lift", () => {
    const [bench] = buildHistories(
      [
        workout("2026-03-02T10:00:00Z", [["Fly", [set(20, 10), set(20, 10)]]]),
        workout("2026-03-04T10:00:00Z", [["Bench", [set(100, 5)]]]),
        workout("2026-03-09T10:00:00Z", [["Bench", [set(100, 5)]]]),
      ],
      chest,
      "UTC",
    );
    expect(bench.title).toBe("Bench");
    expect(bench.sessions.map((session) => session.restDays)).toEqual([2, 5]);
    expect([...bench.muscleSets.values()]).toEqual([2, 1, 1]);
  });
});
