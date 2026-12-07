"use client";
import { useRef, useState } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
export default function ContactForm({ services }) {
  const started = useRef(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          startedAt: started.current || Date.now(),
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setDone(true);
      form.reset();
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  }
  return done ? (
    <div className="contact-success" role="status">
      <CheckCircle2 size={40} />
      <h2>Message received.</h2>
      <p>Thank you for getting in touch. Your message has been saved.</p>
      <button
        className="button secondary"
        onClick={() => {
          setDone(false);
          started.current = 0;
        }}
      >
        Send another message
      </button>
    </div>
  ) : (
    <form
      className="contact-form"
      onFocus={() => {
        if (!started.current) started.current = Date.now();
      }}
      onSubmit={submit}
    >
      <div className="form-grid">
        <label>
          Your name <span>*</span>
          <input
            name="name"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            placeholder="Full name"
          />
        </label>
        <label>
          Email address <span>*</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            placeholder="you@example.com"
          />
        </label>
      </div>
      <label>
        What can I help with?
        <select name="service">
          <option value="">Select a service (optional)</option>
          {services.map((s) => (
            <option key={s.id} value={s.title}>
              {s.title}
            </option>
          ))}
          <option>General enquiry</option>
        </select>
      </label>
      <label>
        Subject
        <input
          name="subject"
          maxLength={160}
          placeholder="A quick overview (optional)"
        />
      </label>
      <label>
        Your message <span>*</span>
        <textarea
          name="message"
          minLength={10}
          maxLength={5000}
          required
          rows={5}
          placeholder="Tell me about your idea, goals, or the problem you’d like to solve."
        />
      </label>
      <div className="honeypot" aria-hidden="true">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="form-note">
        Your details are used to respond to this enquiry.
      </p>
      {status && (
        <p className="notice error" role="alert">
          {status}
        </p>
      )}
      <button className="button primary" disabled={busy}>
        {busy ? "Sending…" : "Send message"}
        <ArrowUpRight size={18} />
      </button>
    </form>
  );
}
