import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ReportView } from "@/components/report-view";
import { PageFrame } from "@/components/site-layout";
import { getMissingOAuthConfiguration, isDemoMode } from "@/lib/hevy/config";
import { HevyApiError } from "@/lib/hevy/api-client";
import { getSession, isExpiring, type Session } from "@/lib/hevy/session";
import type { Report } from "@/lib/model/explain";
import { getReport } from "@/lib/report";

export const metadata: Metadata = { title: "My report" };

export default async function ReportPage() {
  await connection();
  const isReady = !isDemoMode() && getMissingOAuthConfiguration().length === 0;
  const session = isReady ? await getSession() : null;
  if (!session) {
    redirect("/connect");
  }
  if (isExpiring(session)) {
    redirect("/api/hevy/refresh");
  }
  const result = await load(session);

  return (
    <PageFrame>
      <h1 className="text-4xl sm:text-5xl">What works for you</h1>
      {typeof result === "string" ? (
        <section className="sheet mt-8 max-w-2xl" role="alert">
          <p>{result}</p>
          <Link className="button mt-5" href="/connect">
            Connect again
          </Link>
        </section>
      ) : (
        <div className="mt-8">
          <ReportView report={result} />
        </div>
      )}
      <form action="/api/hevy/disconnect" className="mt-14" method="post">
        <button className="button button-plain" type="submit">
          Disconnect Hevy
        </button>
        <p className="mt-2 text-sm text-soft">
          Removes your login and this report from the app right away.
        </p>
      </form>
    </PageFrame>
  );
}

async function load(session: Session): Promise<Report | string> {
  try {
    return await getReport(session);
  } catch (error) {
    const status = error instanceof HevyApiError ? error.status : 0;
    console.error("Report failed:", error instanceof Error ? error.message : "unknown");
    if (status === 401 || status === 403) {
      return "Hevy no longer lets us read your workouts. If you removed the app in Hevy, connect again to use it.";
    }
    if (status === 429) {
      return "Hevy is limiting how fast we can read right now. Wait five minutes and reload this page.";
    }
    return "We could not read your workouts from Hevy. Reload the page in a minute.";
  }
}
