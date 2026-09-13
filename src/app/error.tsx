"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="section stack">
      <h1>A SMALL DETOUR.</h1>
      <p>
        Something went wrong loading this page. Your saved work is still there.
      </p>
      <button className="btn" onClick={reset}>
        Try again →
      </button>
    </div>
  );
}
