import type { HevyWorkout } from "@/lib/hevy/types";

export const DAY_MS = 86_400_000;
/** Estimated maxes drift on long sets, so only sets this short are used. */
const MAX_STRENGTH_REPS = 12;

/** One lift on one day, with everything the levers need to know about it. */
export interface LiftSession {
  /** Days since 1970 in the lifter's own time zone. */
  day: number;
  hour: number;
  /** Natural log of the best estimated one-rep max, in kg. */
  strength: number;
  /** Reps in the set that gave the best estimate. */
  bestReps: number;
  /** Mean reps over the working sets. */
  meanReps: number;
  sets: number;
  /** 0 when this was the first loaded exercise of the workout. */
  position: number;
  /** Days since the same muscle was last trained. Null for the first time. */
  restDays: number | null;
}

export interface LiftHistory {
  id: string;
  title: string;
  muscle: string;
  sessions: LiftSession[];
  /** Working sets for the lift's main muscle, per day. */
  muscleSets: Map<number, number>;
}

export interface ExerciseInfo {
  muscle: string;
}

export function localClock(
  instant: string,
  timeZone: string,
): { day: number; hour: number } | null {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const parts = clockFormat(timeZone).formatToParts(date);
  const part = (type: string) =>
    Number(parts.find((entry) => entry.type === type)?.value);
  return {
    day: Date.UTC(part("year"), part("month") - 1, part("day")) / DAY_MS,
    hour: part("hour") + part("minute") / 60,
  };
}

const formats = new Map<string, Intl.DateTimeFormat>();
function clockFormat(timeZone: string): Intl.DateTimeFormat {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    });
    formats.set(timeZone, format);
  }
  return format;
}

/** Epley estimate. A single is taken at face value. */
export function estimateMax(weightKg: number, reps: number): number {
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

export function buildHistories(
  workouts: HevyWorkout[],
  exercises: Map<string, ExerciseInfo>,
  timeZone: string,
): LiftHistory[] {
  const ordered = workouts
    .flatMap((workout) => {
      const clock = localClock(workout.start_time, timeZone);
      return clock ? [{ workout, ...clock }] : [];
    })
    .sort((left, right) => left.day - right.day || left.hour - right.hour);

  const lifts = new Map<string, LiftHistory>();
  const setsByMuscle = new Map<string, Map<number, number>>();
  const lastTrained = new Map<string, number>();

  for (const { workout, day, hour } of ordered) {
    const trainedToday = new Set<string>();
    let position = 0;

    for (const exercise of workout.exercises ?? []) {
      const working = exercise.sets.filter((set) => set.type !== "warmup");
      if (working.length === 0) {
        continue;
      }
      const id = exercise.exercise_template_id ?? exercise.title.toLowerCase();
      const muscle = exercises.get(id)?.muscle ?? "unknown";
      const muscleKey = muscle === "unknown" ? id : muscle;
      const previous = lastTrained.get(muscleKey);
      const perDay = setsByMuscle.get(muscleKey) ?? new Map<number, number>();
      perDay.set(day, (perDay.get(day) ?? 0) + working.length);
      setsByMuscle.set(muscleKey, perDay);
      trainedToday.add(muscleKey);

      const loaded = working.flatMap((set) =>
        set.weight_kg !== null &&
        set.weight_kg > 0 &&
        set.reps !== null &&
        set.reps >= 1 &&
        set.reps <= MAX_STRENGTH_REPS
          ? [{ max: estimateMax(set.weight_kg, set.reps), reps: set.reps }]
          : [],
      );
      // More assistance means an easier set, so assisted lifts have no usable load.
      if (loaded.length === 0 || /assisted/i.test(exercise.title)) {
        position += 1;
        continue;
      }

      const best = loaded.reduce((top, set) => (set.max > top.max ? set : top));
      const lift = lifts.get(id) ?? {
        id,
        title: exercise.title,
        muscle,
        sessions: [],
        muscleSets: perDay,
      };
      const session: LiftSession = {
        day,
        hour,
        strength: Math.log(best.max),
        bestReps: best.reps,
        meanReps: loaded.reduce((total, set) => total + set.reps, 0) / loaded.length,
        sets: working.length,
        position,
        restDays: previous === undefined ? null : day - previous,
      };
      const last = lift.sessions.at(-1);
      if (last?.day === day) {
        // The same lift twice in a day is one exposure. Keep the stronger record.
        last.sets += session.sets;
        if (session.strength > last.strength) {
          Object.assign(last, {
            strength: session.strength,
            bestReps: session.bestReps,
          });
        }
      } else {
        lift.sessions.push(session);
      }
      lifts.set(id, lift);
      position += 1;
    }
    for (const muscle of trainedToday) {
      lastTrained.set(muscle, day);
    }
  }

  return [...lifts.values()].sort(
    (left, right) => right.sessions.length - left.sessions.length,
  );
}
