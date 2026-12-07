"use client";
import { useState } from "react";
import Link from "next/link";
import { Code2, ArrowRight, LockKeyhole } from "lucide-react";
export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      // Full navigation clears cached private client state after authentication changes.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/admin");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <Link href="/" className="wordmark">
        <span className="mark">
          <Code2 />
        </span>
        Portfolio Studio
      </Link>
      <div className="login-card">
        <LockKeyhole className="accent-text" size={30} />
        <p className="eyebrow">OWNER ACCESS</p>
        <h1>Welcome back.</h1>
        <p className="muted">Your work. Your story. Your space.</p>
        <form onSubmit={submit}>
          <label>
            Email address
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              maxLength={72}
              required
            />
          </label>
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
            <ArrowRight size={18} />
          </button>
        </form>
        <p className="form-note">
          Account recovery is managed by your website administrator.
        </p>
      </div>
      <Link className="inline-link" href="/">
        ← Back to portfolio
      </Link>
    </main>
  );
}
