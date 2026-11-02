export default function Loading() {
  return (
    <div className="section stack" role="status">
      <p className="mono">SETTING THE TABLE…</p>
      <div className="grid" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="skeleton-card" key={index}>
            <span className="skeleton-line w-30" />
            <span className="skeleton-line tall w-90" />
            <span className="skeleton-line w-60" />
            <span className="skeleton-line w-40" />
            <span className="skeleton-button" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading content</span>
    </div>
  );
}
