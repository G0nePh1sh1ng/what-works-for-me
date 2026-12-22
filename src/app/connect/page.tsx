import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/site-layout";
import { getMissingOAuthConfiguration } from "@/lib/hevy/config";

export const metadata: Metadata = {
  title: "Connect",
};

const callbackErrors: Record<string, string> = {
  access_denied: "Hevy access was not approved. You can try connecting again.",
  invalid_state: "The sign-in request expired or could not be verified. Try again.",
  missing_code: "The sign-in did not return an authorization code. Try again.",
  oauth_error: "Hevy could not complete sign-in. Try again later.",
  session_setup_failed:
    "The secure session could not be created. Check the server configuration.",
  token_exchange_failed:
    "The authorization code could not be exchanged. Check OAuth settings and try again.",
};

export default async function ConnectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const params = await searchParams;
  const errorValue = params.error;
  const errorCode = Array.isArray(errorValue) ? errorValue[0] : errorValue;
  const callbackError = errorCode ? callbackErrors[errorCode] : undefined;
  const missingConfiguration = getMissingOAuthConfiguration();

  return (
    <PageFrame>
      <main className="page-width content-page">
        <p className="eyebrow">Your data stays yours</p>
        <h1>Connect your training log.</h1>
        <p className="content-intro">
          OAuth runs on the server. Your credentials and tokens are never rendered into
          browser code or sent to analytics.
        </p>

        <section
          aria-labelledby="connect-title"
          className="panel"
          style={{ maxWidth: "42rem" }}
        >
          <div className="panel-heading">
            <h2 className="panel-title" id="connect-title">
              Hevy account
            </h2>
            <span className="tag">OAUTH</span>
          </div>

          {callbackError ? (
            <div
              aria-live="polite"
              className="notice notice-error"
              role="alert"
              style={{ marginTop: "1rem" }}
            >
              <span aria-hidden="true">!</span>
              <span>
                <strong>Connection issue. </strong>
                {callbackError}
              </span>
            </div>
          ) : null}

          {missingConfiguration.length === 0 ? (
            <div style={{ marginTop: "1rem" }}>
              <p className="muted-copy">
                You will be redirected to the authorization provider configured by this
                app.
              </p>
              <Link
                className="button"
                href="/api/hevy/authorize"
                style={{ marginTop: "1rem" }}
              >
                Continue to connect
              </Link>
            </div>
          ) : (
            <div className="notice" style={{ marginTop: "1rem" }}>
              <span aria-hidden="true">i</span>
              <span>
                <strong>OAuth is not configured yet.</strong> Add the required values
                from the Hevy Developer Portal to your local environment or deployment
                settings. This demo works without credentials.
                <span style={{ display: "block", marginTop: "0.55rem" }}>
                  Missing: {missingConfiguration.join(", ")}
                </span>
              </span>
            </div>
          )}

          <p
            className="muted-copy"
            style={{ marginTop: "1.25rem", fontSize: "0.78rem" }}
          >
            Hevy&apos;s public OpenAPI spec does not publish OAuth URLs, scope names, or
            a numeric rate limit. Configure those values from the developer portal; this
            starter intentionally does not guess them.
          </p>
        </section>

        <p className="muted-copy" style={{ marginTop: "1.4rem" }}>
          <Link className="text-link" href="/privacy">
            Review the privacy notes
          </Link>
        </p>
      </main>
    </PageFrame>
  );
}
