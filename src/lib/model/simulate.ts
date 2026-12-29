import type { HevyWorkout, HevyWorkoutExercise } from "@/lib/hevy/types";
import { DAY_MS } from "./history";
import { seededRandom } from "./stats";

/** What is really true for a made-up lifter. The analysis never sees this. */
export interface Truth {
  /** Bench gains this much less (percent a month) above `setsCut` chest sets a week. */
  setsEffect: number;
  setsCut: number;
  /** Squat is this much stronger (percent) on days with more than `restCut` days of rest. */
  restEffect: number;
  restCut: number;
}

export interface Simulation {
  workouts: HevyWorkout[];
  truth: Truth;
}

export const SIM_EXERCISES = new Map([
  ["79D0BB3A", { muscle: "chest" }],
  ["sim-fly", { muscle: "chest" }],
  ["D04AC939", { muscle: "quadriceps" }],
  ["55E6546F", { muscle: "upper_back" }],
]);

/**
 * A lifter with realistic mess: training blocks that drift, skipped days, good and bad
 * weeks, and slowing gains. `endDay` counts days since 1970.
 */
export function simulateLifter(
  seed: number,
  weeks: number,
  endDay: number,
  truth: Truth,
): Simulation {
  const random = seededRandom(seed);
  const normal = () =>
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const lastMonday = Math.floor((endDay + 3) / 7) * 7 - 3;
  const firstMonday = lastMonday - (weeks - 1) * 7;

  const strength = { bench: Math.log(88), squat: Math.log(120), row: Math.log(80) };
  const form = { bench: 0, squat: 0, row: 0 };
  const recentSets: number[] = [];
  const workouts: HevyWorkout[] = [];
  let lastSquat: number | null = null;
  let block = { chestSets: 12, reps: 6, left: 0 };

  for (let week = 0; week < weeks; week += 1) {
    if (block.left === 0) {
      block = {
        chestSets: 8 + Math.floor(random() * 13),
        reps: 4 + Math.floor(random() * 6),
        left: 3 + Math.floor(random() * 4),
      };
    }
    block.left -= 1;
    const monday = firstMonday + week * 7;
    const chestSets = Math.max(4, block.chestSets + Math.round(normal() * 1.5));
    const plan = [
      { day: 0, share: 0.6 },
      { day: 2 + Math.floor(random() * 2), share: 0.4 },
      { day: 4 + Math.floor(random() * 3), share: 0 },
    ];
    let doneSets = 0;

    for (const lift of ["bench", "squat", "row"] as const) {
      // Good and bad patches last a few weeks.
      form[lift] = form[lift] * 0.6 + normal() * 0.008;
    }

    for (const [slot, { day, share }] of plan.entries()) {
      const date = monday + day;
      if (random() < 0.1 || date > endDay) {
        continue;
      }
      const exercises: HevyWorkoutExercise[] = [];
      const lift = (
        id: string,
        title: string,
        max: number,
        sets: number,
        reps: number,
      ) => {
        const load = Math.exp(max + normal() * 0.012) / (1 + reps / 30);
        exercises.push({
          title,
          exercise_template_id: id,
          sets: Array.from({ length: sets }, () => ({
            type: "normal" as const,
            weight_kg: Math.max(2.5, Math.round(load / 1.25) * 1.25),
            reps,
          })),
        });
      };

      const rest: number | null = lastSquat === null ? null : date - lastSquat;
      const rested = rest !== null && rest > truth.restCut ? truth.restEffect / 100 : 0;
      const reps = Math.max(2, block.reps + Math.round(normal() * 0.7));
      if (slot !== 1) {
        lift(
          "D04AC939",
          "Squat (Barbell)",
          strength.squat + form.squat + rested,
          4,
          reps,
        );
        lastSquat = date;
      }
      if (share > 0) {
        const total = Math.max(2, Math.round(chestSets * share));
        const bench = Math.max(1, Math.ceil(total * 0.6));
        lift(
          "79D0BB3A",
          "Bench Press (Barbell)",
          strength.bench + form.bench,
          bench,
          reps,
        );
        if (total > bench) {
          lift("sim-fly", "Chest Fly (Machine)", Math.log(60), total - bench, 12);
        }
        doneSets += total;
      }
      lift("55E6546F", "Bent Over Row (Barbell)", strength.row + form.row, 3, reps + 2);
      if (random() < 0.3) {
        exercises.reverse();
      }

      const hour = [7, 12, 18][Math.floor(random() * 3)];
      const start = new Date(date * DAY_MS + hour * 3_600_000).toISOString();
      workouts.push({
        id: `sample-${date}`,
        title: "Full body",
        start_time: start,
        end_time: start,
        updated_at: start,
        exercises,
      });
    }

    recentSets.push(doneSets);
    const load = recentSets.slice(-3).reduce((total, value) => total + value, 0) / 3;
    const base = 0.0035 * Math.exp(-week / 90);
    strength.bench +=
      base + (Math.round(load) > truth.setsCut ? truth.setsEffect / 100 / 4.345 : 0);
    strength.squat += base;
    strength.row += base;
  }
  return { workouts, truth };
}
