export default function Loading() {
  return (
    <main className="status-page" aria-busy="true">
      <p role="status">Loading portfolio…</p>
      <div className="loading-bar" />
    </main>
  );
}
