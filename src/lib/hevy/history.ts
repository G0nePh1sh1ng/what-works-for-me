import "server-only";
import type { ExerciseInfo } from "@/lib/model/history";
import { getExerciseTemplates, HevyApiError, syncWorkoutEvents } from "./api-client";
import type { HevyWorkout, WorkoutEvent } from "./types";

export async function readTraining(accessToken: string): Promise<{
  workouts: HevyWorkout[];
  exercises: Map<string, ExerciseInfo>;
}> {
  const [{ events }, exercises] = await Promise.all([
    syncWorkoutEvents(accessToken),
    readMuscles(accessToken),
  ]);
  return { workouts: latestWorkouts(events), exercises };
}

/** Without the exercise permission, sets are counted per lift instead of per muscle. */
async function readMuscles(accessToken: string): Promise<Map<string, ExerciseInfo>> {
  try {
    const templates = await getExerciseTemplates(accessToken);
    return new Map(
      templates.map(({ id, primary_muscle_group }) => [
        id,
        { muscle: primary_muscle_group },
      ]),
    );
  } catch (error) {
    if (error instanceof HevyApiError && error.status === 403) {
      return new Map();
    }
    throw error;
  }
}

/** Events come newest first, so the first mention of a workout is its current state. */
export function latestWorkouts(events: WorkoutEvent[]): HevyWorkout[] {
  const seen = new Set<string>();
  const workouts: HevyWorkout[] = [];
  for (const event of events) {
    const id = event.type === "updated" ? event.workout.id : event.id;
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    if (event.type === "updated") {
      workouts.push(event.workout);
    }
  }
  return workouts;
}
