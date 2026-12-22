"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page-width content-page">
      <p className="eyebrow">Something went wrong</p>
      <h1>We could not load this page.</h1>
      <p className="content-intro" role="alert">
        {error.message || "An unexpected error occurred."}
      </p>
      <button className="button" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
