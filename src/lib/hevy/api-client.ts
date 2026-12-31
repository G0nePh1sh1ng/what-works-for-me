import "server-only";
import { getHevyApiBaseUrl } from "./config";
import type {
  HevyExerciseTemplate,
  PaginatedWorkoutEvents,
  WorkoutEvent,
  WorkoutEventsSync,
} from "./types";

const WORKOUT_EVENTS_PATH = "/v1/workouts/events";
const WORKOUT_EVENTS_PAGE_SIZE = 10;
const DEFAULT_SINCE = "1970-01-01T00:00:00Z";
const DEFAULT_MAX_RETRIES = 3;
/** Quick enough for a long history, gentle on the limit every user shares. */
const PARALLEL_PAGES = 4;

export class HevyApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "HevyApiError";
  }
}

export async function getWorkoutEventsPage(
  accessToken: string,
  options: { since?: string; page?: number; pageSize?: number } = {},
): Promise<PaginatedWorkoutEvents> {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? WORKOUT_EVENTS_PAGE_SIZE;

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Workout event page must be an integer greater than zero.");
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 10) {
    throw new Error("Hevy workout events pageSize must be between 1 and 10.");
  }

  const url = new URL(
    WORKOUT_EVENTS_PATH.slice(1),
    ensureTrailingSlash(getHevyApiBaseUrl()),
  );
  url.searchParams.set("page", String(page));
  url.searchParams.set("pageSize", String(pageSize));
  url.searchParams.set("since", options.since ?? DEFAULT_SINCE);

  const response = await requestJson<unknown>(url, accessToken);
  return parseWorkoutEventsPage(response);
}

export async function syncWorkoutEvents(
  accessToken: string,
  since = DEFAULT_SINCE,
): Promise<WorkoutEventsSync> {
  const firstPage = await getWorkoutEventsPage(accessToken, { since, page: 1 });
  const events = [...firstPage.events];

  for (let page = 2; page <= firstPage.page_count; page += PARALLEL_PAGES) {
    const pages = Array.from(
      { length: Math.min(PARALLEL_PAGES, firstPage.page_count - page + 1) },
      (_, offset) => page + offset,
    );
    const results = await Promise.all(
      pages.map((number) => getWorkoutEventsPage(accessToken, { since, page: number })),
    );
    if (results.some((result) => result.page_count !== firstPage.page_count)) {
      throw new Error("Hevy workout events pagination changed during sync.");
    }
    events.push(...results.flatMap((result) => result.events));
  }

  return {
    events,
    nextCursor: getNewestEventTimestamp(events) ?? since,
  };
}

export async function getExerciseTemplates(
  accessToken: string,
): Promise<HevyExerciseTemplate[]> {
  const first = await getTemplatePage(accessToken, 1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pageCount - 1) }, (_, index) =>
      getTemplatePage(accessToken, index + 2),
    ),
  );
  return [first, ...rest].flatMap((page) => page.templates);
}

async function getTemplatePage(
  accessToken: string,
  page: number,
): Promise<{ pageCount: number; templates: HevyExerciseTemplate[] }> {
  const url = new URL(
    "v1/exercise_templates",
    ensureTrailingSlash(getHevyApiBaseUrl()),
  );
  url.searchParams.set("page", String(page));
  url.searchParams.set("pageSize", "100");
  const body = await requestJson<{
    page_count?: unknown;
    exercise_templates?: unknown;
  }>(url, accessToken);
  if (!Number.isInteger(body.page_count) || !Array.isArray(body.exercise_templates)) {
    throw new Error("Hevy returned an invalid exercise page.");
  }
  return {
    pageCount: body.page_count as number,
    templates: body.exercise_templates.filter(isExerciseTemplate),
  };
}

function isExerciseTemplate(value: unknown): value is HevyExerciseTemplate {
  const template = value as Partial<HevyExerciseTemplate> | null;
  return (
    typeof template?.id === "string" &&
    typeof template.primary_muscle_group === "string"
  );
}

async function requestJson<T>(url: URL, accessToken: string): Promise<T> {
  let retries = 0;

  while (true) {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      // A dropped or very slow connection. Reading again is safe, once.
      if (retries > 0) {
        throw error;
      }
      retries += 1;
      continue;
    }

    if (response.ok) {
      return (await response.json()) as T;
    }

    // The rate limit window lasts minutes and the 429 names no wait, so retrying
    // straight away would only fail again.
    const retryAfter = response.headers.get("retry-after");
    const canRetry =
      response.status >= 500 || (response.status === 429 && retryAfter !== null);
    if (canRetry && retries < DEFAULT_MAX_RETRIES) {
      await delay(getRetryDelay(retryAfter, retries));
      retries += 1;
      continue;
    }

    throw new HevyApiError(
      `Hevy API request failed with HTTP ${response.status}.`,
      response.status,
    );
  }
}

function parseWorkoutEventsPage(value: unknown): PaginatedWorkoutEvents {
  if (typeof value !== "object" || value === null) {
    throw new Error("Hevy returned an invalid workout events page.");
  }

  const page = value as Record<string, unknown>;
  if (
    !Number.isInteger(page.page) ||
    !Number.isInteger(page.page_count) ||
    (page.page as number) < 1 ||
    (page.page_count as number) < 0 ||
    ((page.page_count as number) > 0 &&
      (page.page_count as number) < (page.page as number)) ||
    !Array.isArray(page.events)
  ) {
    throw new Error("Hevy returned an invalid workout events page.");
  }
  if ((page.page_count as number) === 0 && page.events.length > 0) {
    throw new Error("Hevy returned events for a page with no available pages.");
  }

  const events = page.events.map(parseWorkoutEvent);
  return {
    page: page.page as number,
    page_count: page.page_count as number,
    events,
  };
}

function parseWorkoutEvent(value: unknown): WorkoutEvent {
  if (typeof value !== "object" || value === null) {
    throw new Error("Hevy returned an invalid workout event.");
  }

  const event = value as Record<string, unknown>;
  if (event.type === "deleted" && typeof event.id === "string") {
    if (event.deleted_at !== undefined && typeof event.deleted_at !== "string") {
      throw new Error("Hevy returned an invalid deleted workout event.");
    }

    return {
      type: "deleted",
      id: event.id,
      deleted_at: event.deleted_at,
    };
  }

  if (event.type === "updated" && isWorkout(event.workout)) {
    return { type: "updated", workout: event.workout };
  }

  throw new Error("Hevy returned an unknown workout event shape.");
}

function isWorkout(
  value: unknown,
): value is Extract<WorkoutEvent, { type: "updated" }>["workout"] {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const workout = value as Record<string, unknown>;
  return (
    typeof workout.id === "string" &&
    typeof workout.title === "string" &&
    typeof workout.start_time === "string" &&
    typeof workout.updated_at === "string"
  );
}

function getNewestEventTimestamp(events: WorkoutEvent[]): string | null {
  let newestTimestamp: string | null = null;
  let newestTime = Number.NEGATIVE_INFINITY;

  for (const event of events) {
    const timestamp =
      event.type === "updated" ? event.workout.updated_at : event.deleted_at;
    if (!timestamp) {
      continue;
    }

    const time = Date.parse(timestamp);
    if (Number.isFinite(time) && time > newestTime) {
      newestTime = time;
      newestTimestamp = timestamp;
    }
  }

  return newestTimestamp;
}

function getRetryDelay(retryAfter: string | null, retryIndex: number): number {
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) {
      return Math.max(0, seconds * 1000);
    }

    const retryAt = Date.parse(retryAfter);
    if (Number.isFinite(retryAt)) {
      return Math.max(0, retryAt - Date.now());
    }
  }

  return 250 * 2 ** retryIndex;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function ensureTrailingSlash(url: URL): URL {
  const normalized = new URL(url);
  if (!normalized.pathname.endsWith("/")) {
    normalized.pathname += "/";
  }
  return normalized;
}
