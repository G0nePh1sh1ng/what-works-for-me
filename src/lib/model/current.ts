import type { LiftHistory } from "./history";
import { byWeek, trainingWindow, weeklySets, type LeverId } from "./levers";
import { median } from "./stats";

const RECENT_SESSIONS = 6;

/** Where the lifter sits on each lever right now, in the units the levers use. */
export function currentLevers(history: LiftHistory): Partial<Record<LeverId, number>> {
  const weeks = byWeek(history.sessions);
  // The latest week may be half done, so the last full stretch is used instead.
  const last = Math.max(...weeks.keys()) - 1;
  const window = trainingWindow(history, weeks, weeklySets(history), last);
  const recent = history.sessions.slice(-RECENT_SESSIONS);
  const rests = recent.flatMap((session) => session.restDays ?? []);
  return {
    ...(window
      ? {
          sets: Math.round(window.setsPerWeek),
          days: Math.round(window.daysPerWeek * 10) / 10,
          reps: Math.round(window.reps),
        }
      : {}),
    ...(rests.length ? { rest: median(rests) } : {}),
    order: median(recent.map((session) => session.position)),
    hour: median(recent.map((session) => Math.floor(session.hour))),
  };
}
