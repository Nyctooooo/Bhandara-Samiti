export default function Loading() {
  return (
    <div className="section stack" role="status">
      <p className="mono">SETTING THE TABLE…</p>
      <div className="loading" />
      <span className="sr-only">Loading content</span>
    </div>
  );
}
