"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page-width content-page">
      <p className="eyebrow">Dashboard error</p>
      <h1>Your training view could not load.</h1>
      <p className="content-intro" role="alert">
        {error.message || "The dashboard encountered an unexpected error."}
      </p>
      <button className="button" onClick={reset} type="button">
        Retry
      </button>
    </main>
  );
}
