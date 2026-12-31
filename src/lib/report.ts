import "server-only";
import { readTraining } from "./hevy/history";
import type { Session } from "./hevy/session";
import { analyze } from "./model/analyze";
import { explain, type Report } from "./model/explain";
import { buildHistories } from "./model/history";

const KEEP_MS = 15 * 60_000;

interface SavedReport {
  report: Report;
  timeZone: string;
  until: number;
}

/**
 * Finished reports only, in memory, so a reload does not read all of Hevy again. Next.js
 * loads this file separately for pages and for routes. The map hangs on globalThis so that
 * disconnecting, which is a route, really clears what the page saved.
 */
const shared = globalThis as typeof globalThis & {
  whatWorksReports?: Map<string, SavedReport>;
};
const recent = (shared.whatWorksReports ??= new Map());

export async function getReport(session: Session): Promise<Report> {
  const now = Date.now();
  for (const [userId, entry] of recent) {
    if (entry.until <= now) {
      recent.delete(userId);
    }
  }
  const saved = recent.get(session.userId);
  if (saved?.timeZone === session.timeZone) {
    return saved.report;
  }
  const { workouts, exercises } = await readTraining(session.accessToken);
  const histories = buildHistories(workouts, exercises, session.timeZone);
  const report = explain(analyze(histories), histories);
  recent.set(session.userId, {
    report,
    timeZone: session.timeZone,
    until: now + KEEP_MS,
  });
  return report;
}

export function forgetReport(userId: string): void {
  recent.delete(userId);
}
