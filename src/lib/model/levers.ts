import type { LiftHistory, LiftSession } from "./history";
import type { LeverTestOptions, Observation } from "./lever-test";
import { mean } from "./stats";

export type LeverId = "sets" | "days" | "reps" | "rest" | "order" | "hour";

export interface Lever {
  id: LeverId;
  /**
   * "block" levers are judged on how fast the lift grows over the next three weeks.
   * "day" levers are judged on how strong the lift is that same day.
   */
  kind: "block" | "day";
  options: LeverTestOptions;
  observe: (history: LiftHistory) => Observation[];
}

/** Weeks averaged on each side of a comparison. */
export const WINDOW_WEEKS = 3;
const TREND_WEEKS = 8;
const WEEKS_PER_MONTH = 365.25 / 12 / 7;
const NEIGHBOURS = 3;
/** Longer gaps are breaks from training, not rest days. */
const LONGEST_REST = 10;

const BLOCK_TEST = {
  minObservations: 36,
  minGroup: 8,
  overlap: 2 * WINDOW_WEEKS,
  // Three-week averages blur when a change took hold. See docs/METHOD.md.
  recovers: 0.7,
};
const DAY_TEST = { minObservations: 40, minGroup: 8, overlap: NEIGHBOURS + 1 };

export const LEVERS: Lever[] = [
  {
    id: "sets",
    kind: "block",
    options: BLOCK_TEST,
    observe: (history) =>
      observeWeeks(history, (window) => Math.round(window.setsPerWeek)),
  },
  {
    id: "days",
    kind: "block",
    options: BLOCK_TEST,
    observe: (history) =>
      observeWeeks(history, (window) => round(window.daysPerWeek, 1)),
  },
  {
    id: "reps",
    kind: "block",
    options: BLOCK_TEST,
    observe: (history) => observeWeeks(history, (window) => Math.round(window.reps)),
  },
  {
    id: "rest",
    kind: "day",
    options: DAY_TEST,
    observe: (history) =>
      observeDays(history, (session) =>
        session.restDays !== null && session.restDays <= LONGEST_REST
          ? session.restDays
          : null,
      ),
  },
  {
    id: "order",
    kind: "day",
    options: DAY_TEST,
    observe: (history) => observeDays(history, (session) => session.position),
  },
  {
    id: "hour",
    kind: "day",
    options: DAY_TEST,
    observe: (history) => observeDays(history, (session) => Math.floor(session.hour)),
  },
];

export interface Week {
  strength: number;
  bestReps: number;
  meanReps: number;
  days: number;
}

export function weekIndex(day: number): number {
  // Day 0 was a Thursday, so this makes weeks start on Monday.
  return Math.floor((day + 3) / 7);
}

/** Averages, not weekly bests: a weekly best rises just from having more tries. */
export function byWeek(sessions: LiftSession[]): Map<number, Week> {
  const groups = new Map<number, LiftSession[]>();
  for (const session of sessions) {
    const week = weekIndex(session.day);
    groups.set(week, [...(groups.get(week) ?? []), session]);
  }
  return new Map(
    [...groups].map(([week, group]) => [
      week,
      {
        strength: mean(group.map((entry) => entry.strength)),
        bestReps: mean(group.map((entry) => entry.bestReps)),
        meanReps: mean(group.map((entry) => entry.meanReps)),
        days: group.length,
      },
    ]),
  );
}

export interface TrainingWindow {
  setsPerWeek: number;
  daysPerWeek: number;
  reps: number;
}

/** What the three weeks ending with `week` looked like. Null with too little training. */
export function trainingWindow(
  history: LiftHistory,
  weeks: Map<number, Week>,
  setsPerWeek: Map<number, number>,
  week: number,
): TrainingWindow | null {
  const present = span(week - WINDOW_WEEKS + 1, week).flatMap(
    (entry) => weeks.get(entry) ?? [],
  );
  if (present.length < WINDOW_WEEKS - 1) {
    return null;
  }
  return {
    setsPerWeek:
      span(week - WINDOW_WEEKS + 1, week).reduce(
        (total, entry) => total + (setsPerWeek.get(entry) ?? 0),
        0,
      ) / WINDOW_WEEKS,
    daysPerWeek: present.reduce((total, entry) => total + entry.days, 0) / WINDOW_WEEKS,
    reps: mean(present.map((entry) => entry.meanReps)),
  };
}

export function weeklySets(history: LiftHistory): Map<number, number> {
  const totals = new Map<number, number>();
  for (const [day, sets] of history.muscleSets) {
    const week = weekIndex(day);
    totals.set(week, (totals.get(week) ?? 0) + sets);
  }
  return totals;
}

/**
 * One observation per week: how training looked for three weeks, and how much stronger
 * the lift was over the three weeks after that, as percent per month.
 */
function observeWeeks(
  history: LiftHistory,
  pick: (window: TrainingWindow) => number,
): Observation[] {
  const weeks = byWeek(history.sessions);
  const sets = weeklySets(history);
  const present = [...weeks.keys()];
  if (present.length === 0) {
    return [];
  }

  const observations: Observation[] = [];
  for (const week of span(Math.min(...present), Math.max(...present) - 1)) {
    const window = trainingWindow(history, weeks, sets, week);
    const before = pickWeeks(weeks, week - WINDOW_WEEKS + 1, week);
    const after = pickWeeks(weeks, week + 1, week + WINDOW_WEEKS);
    if (!window || after.length < WINDOW_WEEKS - 1) {
      continue;
    }
    const level = mean(before.map((entry) => entry.strength));
    const earlier = pickWeeks(
      weeks,
      week - WINDOW_WEEKS - TREND_WEEKS + 1,
      week - WINDOW_WEEKS,
    );
    observations.push({
      lever: pick(window),
      outcome:
        ((mean(after.map((entry) => entry.strength)) - level) * 100 * WEEKS_PER_MONTH) /
        WINDOW_WEEKS,
      controls: [
        // Gains slow down over the years.
        week,
        // A good or bad patch tends to drift back to normal by itself.
        earlier.length ? level - mean(earlier.map((entry) => entry.strength)) : 0,
        // Estimated maxes shift when the rep range does.
        mean(after.map((entry) => entry.bestReps)) -
          mean(before.map((entry) => entry.bestReps)),
      ],
    });
  }
  return observations;
}

/** One observation per session: how strong it was next to the sessions around it. */
function observeDays(
  { sessions }: LiftHistory,
  pick: (session: LiftSession) => number | null,
): Observation[] {
  return sessions.flatMap((session, index) => {
    const lever = pick(session);
    const around = [
      ...sessions.slice(Math.max(0, index - NEIGHBOURS), index),
      ...sessions.slice(index + 1, index + 1 + NEIGHBOURS),
    ];
    if (lever === null || around.length < NEIGHBOURS) {
      return [];
    }
    return [
      {
        lever,
        around: around.flatMap((entry) => pick(entry) ?? []),
        outcome: (session.strength - mean(around.map((entry) => entry.strength))) * 100,
        controls: [
          session.bestReps - mean(around.map((entry) => entry.bestReps)),
          // Corrects for trend where the neighbours are not evenly spread.
          session.day - mean(around.map((entry) => entry.day)),
        ],
      },
    ];
  });
}

function pickWeeks(weeks: Map<number, Week>, from: number, to: number): Week[] {
  return span(from, to).flatMap((week) => weeks.get(week) ?? []);
}

function span(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
