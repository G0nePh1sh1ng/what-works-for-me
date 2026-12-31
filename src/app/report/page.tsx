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

/** Vercel's longest allowed time on the free plan, for people with years of workouts. */
export const maxDuration = 300;

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  await connection();
  const isReady = !isDemoMode() && getMissingOAuthConfiguration().length === 0;
  const session = isReady ? await getSession() : null;
  if (!session) {
    redirect("/connect");
  }
  // "fresh" means the login was renewed a moment ago, so short logins cannot loop.
  if (isExpiring(session) && !(await searchParams).fresh) {
    redirect("/api/hevy/refresh");
  }
  const result = await load(session);

  return (
    <PageFrame>
      <h1 className="text-4xl sm:text-5xl">What works for you</h1>
      {typeof result === "string" ? (
        <section className="mt-6 max-w-2xl" role="alert">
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
          Deletes your login right away. Any copy of this report in our server’s memory
          is gone within 15 minutes.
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
