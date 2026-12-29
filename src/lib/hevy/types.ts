export type HevySetType = "normal" | "warmup" | "failure" | "dropset";

export interface HevyWorkoutSet {
  type: HevySetType;
  weight_kg: number | null;
  reps: number | null;
  distance_meters?: number | null;
  duration_seconds?: number | null;
  rpe?: number | null;
}

export interface HevyWorkoutExercise {
  title: string;
  exercise_template_id?: string;
  sets: HevyWorkoutSet[];
}

export interface HevyWorkout {
  id: string;
  title: string;
  start_time: string;
  end_time?: string;
  updated_at: string;
  exercises?: HevyWorkoutExercise[];
}

export interface UpdatedWorkoutEvent {
  type: "updated";
  workout: HevyWorkout;
}

export interface DeletedWorkoutEvent {
  type: "deleted";
  id: string;
  deleted_at?: string;
}

export type WorkoutEvent = UpdatedWorkoutEvent | DeletedWorkoutEvent;

export interface PaginatedWorkoutEvents {
  page: number;
  page_count: number;
  events: WorkoutEvent[];
}

export interface WorkoutEventsSync {
  events: WorkoutEvent[];
  nextCursor: string;
}

export interface HevyExerciseTemplate {
  id: string;
  title: string;
  primary_muscle_group: string;
}
