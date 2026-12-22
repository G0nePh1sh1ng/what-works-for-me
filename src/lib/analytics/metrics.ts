export interface MetricSet {
  type: "normal" | "warmup" | "failure" | "dropset";
  weightKg: number | null;
  reps: number | null;
}

export interface ExerciseMetrics {
  muscles: string[];
  sets: MetricSet[];
}

export interface MuscleSetCount {
  muscle: string;
  sets: number;
}

export function estimateOneRepMax(weightKg: number, reps: number): number | null {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(reps) ||
    weightKg <= 0 ||
    !Number.isInteger(reps) ||
    reps < 1
  ) {
    return null;
  }

  if (reps === 1) {
    return weightKg;
  }

  return weightKg * (1 + reps / 30);
}

export function calculateVolumeKg(exercises: ExerciseMetrics[]): number {
  return exercises.reduce(
    (volume, exercise) =>
      volume +
      exercise.sets.reduce((exerciseVolume, set) => {
        if (
          set.type === "warmup" ||
          set.weightKg === null ||
          set.reps === null ||
          set.weightKg <= 0 ||
          set.reps <= 0
        ) {
          return exerciseVolume;
        }

        return exerciseVolume + set.weightKg * set.reps;
      }, 0),
    0,
  );
}

export function countSetsPerMuscle(exercises: ExerciseMetrics[]): MuscleSetCount[] {
  const counts = new Map<string, number>();

  for (const exercise of exercises) {
    const muscles = new Set(
      exercise.muscles.map((muscle) => muscle.trim().toLowerCase()).filter(Boolean),
    );
    const workingSets = exercise.sets.filter((set) => set.type !== "warmup").length;

    for (const muscle of muscles) {
      counts.set(muscle, (counts.get(muscle) ?? 0) + workingSets);
    }
  }

  return [...counts.entries()]
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((left, right) => left.muscle.localeCompare(right.muscle));
}
