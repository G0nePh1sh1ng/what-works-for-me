import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PageFrame } from "@/components/site-layout";
import { TimeZoneField } from "@/components/time-zone-field";
import { getMissingOAuthConfiguration, isDemoMode } from "@/lib/hevy/config";

export const metadata: Metadata = { title: "Connect Hevy" };

const messages: Record<string, string> = {
  access_denied: "You declined access in Hevy, so nothing was read.",
  invalid_state: "That sign-in took too long or was already used. Try again.",
  oauth_error: "Hevy could not finish the sign-in. Try again.",
  token_exchange_failed: "Hevy did not accept the sign-in. Try again in a minute.",
  ended: "Your Hevy connection has ended. Connect again to see your report.",
  hevy_down: "Hevy did not answer. Try your report again in a minute.",
};

export default async function ConnectPage({ searchParams }: PageProps<"/connect">) {
  await connection();
  const { error, done } = await searchParams;
  const isReady = !isDemoMode() && getMissingOAuthConfiguration().length === 0;
  return (
    <PageFrame>
      <div className="max-w-2xl">
        <h1 className="text-4xl sm:text-5xl">Check your own log</h1>
        {typeof error === "string" && messages[error] ? (
          <p className="mt-5 border-l-4 border-other pl-3" role="alert">
            {messages[error]}
          </p>
        ) : null}
        {done ? (
          <p className="mt-5 border-l-4 border-better pl-3" role="status">
            Disconnected. To remove the app’s permission too, open your Hevy settings.
          </p>
        ) : null}
        <p className="mt-5 text-lg">
          We read your workouts, work out your report, and keep neither the workouts nor
          a profile of you.
        </p>
        <ul className="mt-5 list-disc space-y-2 pl-5">
          <li>
            We ask Hevy for your workouts and the exercise list. We can’t change
            anything.
          </li>
          <li>
            Slow effects need about nine months of regular logging. More is better.
          </li>
          <li>No AI service sees your data. The report is plain statistics.</li>
          <li>
            Hevy also sends your username and profile picture. Neither is kept. You need
            to be 16 or over.
          </li>
        </ul>
        {isReady ? (
          <form action="/api/hevy/authorize" className="mt-7" method="post">
            <TimeZoneField fallback="UTC" />
            <button className="button" type="submit">
              Connect Hevy
            </button>
          </form>
        ) : (
          <div className="mt-7 bg-tint p-5">
            <p>
              Hevy login is not switched on for this copy of the app. The sample report
              shows everything it does.
            </p>
            <Link className="button mt-4" href="/sample">
              See a sample report
            </Link>
          </div>
        )}
        <p className="mt-6">
          <Link className="text-link" href="/privacy">
            What we read and keep
          </Link>
        </p>
      </div>
    </PageFrame>
  );
}
