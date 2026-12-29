"use client";

export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="shell py-20">
      <h1 className="text-4xl">This page did not load</h1>
      <p className="mt-4" role="alert">
        Something went wrong on our side. Try again.
      </p>
      <button className="button mt-6" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
