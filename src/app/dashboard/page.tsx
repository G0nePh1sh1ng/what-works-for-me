import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PageFrame } from "@/components/site-layout";
import {
  calculateVolumeKg,
  countSetsPerMuscle,
  estimateOneRepMax,
} from "@/lib/analytics/metrics";
import { demoWorkouts } from "@/lib/analytics/demo-data";
import { getWorkoutEventsPage } from "@/lib/hevy/api-client";
import { isDemoMode } from "@/lib/hevy/config";
import { getHevySession } from "@/lib/hevy/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  await connection();
  const demoMode = isDemoMode();
  let connected = false;
  let liveEventCount: number | null = null;
  let sessionError: string | null = null;

  if (!demoMode) {
    try {
      const session = await getHevySession();
      if (session) {
        liveEventCount = (await getWorkoutEventsPage(session.accessToken)).events
          .length;
        connected = true;
      }
    } catch (error) {
      sessionError =
        error instanceof Error ? error.message : "The saved session is invalid.";
    }
  }

  const demoExercises = demoWorkouts.flatMap((workout) => workout.exercises);
  const volume = calculateVolumeKg(demoExercises);
  const chestSets =
    countSetsPerMuscle(demoExercises).find((entry) => entry.muscle === "chest")?.sets ??
    0;
  const benchSet = demoWorkouts[0]?.exercises[0]?.sets.find(
    (set) => set.type === "normal" && set.weightKg !== null && set.reps !== null,
  );
  const estimatedMax =
    benchSet?.weightKg !== null &&
    benchSet?.weightKg !== undefined &&
    benchSet.reps !== null
      ? estimateOneRepMax(benchSet.weightKg, benchSet.reps)
      : null;

  return (
    <PageFrame>
      <main className="page-width content-page">
        <p className="eyebrow">Training overview</p>
        <div className="panel-heading">
          <div>
            <h1 style={{ marginBottom: "0.5rem" }}>Your dashboard.</h1>
            <p className="muted-copy">
              A starter view for training history and simple, transparent metrics.
            </p>
          </div>
          <span className={`tag${demoMode ? " tag-live" : ""}`}>
            {demoMode
              ? "DEMO DATA"
              : sessionError
                ? "CHECK CONNECTION"
                : connected
                  ? "CONNECTED"
                  : "NOT CONNECTED"}
          </span>
        </div>

        {sessionError ? (
          <div
            aria-live="polite"
            className="notice notice-error"
            role="alert"
            style={{ marginTop: "1.25rem" }}
          >
            <span aria-hidden="true">!</span>
            <span>
              <strong>Session error. </strong>
              {sessionError}{" "}
              <Link className="text-link" href="/connect">
                Reconnect your account
              </Link>
              .
            </span>
          </div>
        ) : null}

        {demoMode ? (
          <>
            <div className="dashboard-grid">
              <Metric label="Sessions shown" value={String(demoWorkouts.length)} />
              <Metric
                label="Sample loaded volume"
                value={`${Math.round(volume).toLocaleString()} kg`}
              />
              <Metric label="Chest working sets" value={String(chestSets)} />
            </div>

            <section aria-labelledby="recent-title" className="panel">
              <div className="panel-heading">
                <h2 className="panel-title" id="recent-title">
                  Recent sessions
                </h2>
                <span className="tag">FICTIONAL EXAMPLES</span>
              </div>
              <div className="workout-list">
                {demoWorkouts.map((workout) => (
                  <article className="workout-item" key={workout.id}>
                    <div>
                      <h3 className="workout-name">{workout.title}</h3>
                      <p className="workout-meta">
                        {new Date(workout.startedAt).toLocaleDateString("en", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          timeZone: "UTC",
                        })}
                        {" - "}
                        {workout.exercises.length} exercises
                      </p>
                    </div>
                    <span className="tag">
                      {workout.exercises.reduce(
                        (total, exercise) =>
                          total +
                          exercise.sets.filter((set) => set.type !== "warmup").length,
                        0,
                      )}{" "}
                      sets
                    </span>
                  </article>
                ))}
              </div>
              <p
                className="muted-copy"
                style={{ marginTop: "1rem", fontSize: "0.78rem" }}
              >
                {estimatedMax === null
                  ? "Estimated 1RM is unavailable for the sample lift."
                  : `Sample bench estimated 1RM: ${estimatedMax.toFixed(1)} kg (Epley estimate).`}
              </p>
            </section>
          </>
        ) : connected ? (
          <section
            aria-labelledby="connected-title"
            className="panel"
            style={{ marginTop: "1.5rem" }}
          >
            <div className="empty-state">
              <h2 id="connected-title">
                {liveEventCount === 0
                  ? "No workout history yet."
                  : "Your account is connected."}
              </h2>
              <p>
                {liveEventCount === 0
                  ? "The workout events feed is empty for this account. Log a workout in Hevy, then return to see changes."
                  : `This dashboard is intentionally a placeholder. The workout events feed returned ${liveEventCount} events on its newest page. Add a persistence layer before implementing full history sync.`}
              </p>
              <form action="/api/hevy/disconnect" method="post">
                <button
                  className="button button-secondary"
                  style={{ marginTop: "1rem" }}
                  type="submit"
                >
                  Disconnect account
                </button>
              </form>
            </div>
          </section>
        ) : (
          <section
            aria-labelledby="empty-title"
            className="panel"
            style={{ marginTop: "1.5rem" }}
          >
            <div className="empty-state">
              <h2 id="empty-title">
                {sessionError
                  ? "We could not load your account."
                  : "No account connected yet."}
              </h2>
              <p>
                {sessionError
                  ? "Check the connection and try again."
                  : "Connect an account when OAuth is configured, or switch on demo mode to explore sample metrics."}
              </p>
              <Link className="button" href="/connect" style={{ marginTop: "1rem" }}>
                {sessionError ? "Review connection" : "Set up connection"}
              </Link>
            </div>
          </section>
        )}
      </main>
    </PageFrame>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-card">
      <span className="muted-copy">{label}</span>
      <strong className="metric-number">{value}</strong>
    </div>
  );
}
