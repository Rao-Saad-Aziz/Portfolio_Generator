import Link from "next/link";
export default function NotFound() {
  return (
    <main className="status-page">
      <p className="eyebrow">404 / NOT FOUND</p>
      <h1>This page took a different path.</h1>
      <Link className="button primary" href="/">
        Back to home
      </Link>
    </main>
  );
}
