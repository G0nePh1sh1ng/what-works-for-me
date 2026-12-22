import type { ExerciseMetrics } from "./metrics";

export interface DemoWorkoutExercise extends ExerciseMetrics {
  name: string;
  sets: Array<ExerciseMetrics["sets"][number]>;
}

export interface DemoWorkout {
  id: string;
  title: string;
  startedAt: string;
  exercises: DemoWorkoutExercise[];
}

export const demoWorkouts: DemoWorkout[] = [
  {
    id: "demo-upper-2026-12-19",
    title: "Upper body strength",
    startedAt: "2026-12-19T17:30:00.000Z",
    exercises: [
      {
        name: "Bench press",
        muscles: ["chest", "triceps"],
        sets: [
          { type: "warmup", weightKg: 40, reps: 8 },
          { type: "normal", weightKg: 75, reps: 6 },
          { type: "normal", weightKg: 75, reps: 6 },
          { type: "normal", weightKg: 72.5, reps: 7 },
        ],
      },
      {
        name: "Barbell row",
        muscles: ["upper back", "biceps"],
        sets: [
          { type: "normal", weightKg: 65, reps: 8 },
          { type: "normal", weightKg: 65, reps: 8 },
          { type: "normal", weightKg: 60, reps: 10 },
        ],
      },
      {
        name: "Dumbbell shoulder press",
        muscles: ["shoulders"],
        sets: [
          { type: "normal", weightKg: 22.5, reps: 10 },
          { type: "normal", weightKg: 22.5, reps: 9 },
          { type: "normal", weightKg: 20, reps: 11 },
        ],
      },
    ],
  },
  {
    id: "demo-lower-2026-12-17",
    title: "Lower body volume",
    startedAt: "2026-12-17T18:05:00.000Z",
    exercises: [
      {
        name: "Back squat",
        muscles: ["quadriceps", "glutes"],
        sets: [
          { type: "warmup", weightKg: 40, reps: 8 },
          { type: "normal", weightKg: 95, reps: 6 },
          { type: "normal", weightKg: 95, reps: 6 },
          { type: "normal", weightKg: 90, reps: 8 },
        ],
      },
      {
        name: "Romanian deadlift",
        muscles: ["hamstrings", "glutes"],
        sets: [
          { type: "normal", weightKg: 80, reps: 8 },
          { type: "normal", weightKg: 80, reps: 8 },
          { type: "normal", weightKg: 75, reps: 10 },
        ],
      },
    ],
  },
];
