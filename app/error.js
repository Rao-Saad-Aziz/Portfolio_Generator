"use client";
export default function ErrorPage({ reset }) {
  return (
    <main className="status-page">
      <p className="eyebrow">TEMPORARILY UNAVAILABLE</p>
      <h1>We couldn’t load this page.</h1>
      <p>Please try again in a moment.</p>
      <button className="button primary" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
