"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { WAITLIST_RESULTS, type WaitlistResult } from "@/lib/waitlist";

const MESSAGES: Record<WaitlistResult, string> = {
  ok: "Almost there. Check your inbox to confirm.",
  already: "You’re already on the list.",
  invalid: "That doesn’t look like an email address.",
  error: "Couldn’t reach the list. Try again in a moment.",
};

const isDone = (r: WaitlistResult | null) => r === "ok" || r === "already";

/**
 * The launch waitlist. A plain form that posts to /api/waitlist, so it works with JavaScript off
 * (the route answers with a redirect and the page passes the outcome back in as `initial`).
 * With JavaScript it posts JSON instead and stays put. Once someone is on the list the field and
 * button fade away and the message takes their place, in the same space, so nothing below moves;
 * after a typo or a failed request the email stays in the field to fix and send again.
 */
export function Waitlist({ initial }: { initial: WaitlistResult | null }) {
  const id = useId();
  const [result, setResult] = useState<WaitlistResult | null>(initial);
  const [pending, setPending] = useState(false);
  const message = useRef<HTMLParagraphElement>(null);
  const done = isDone(result);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "");
    const website = String(data.get("website") ?? "");
    setPending(true);
    setResult(null); // clears the line, so the same message said twice is announced twice
    let next: WaitlistResult = "error";
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      const body: unknown = await res.json();
      const r = (body as { result?: unknown } | null)?.result;
      if (WAITLIST_RESULTS.includes(r as WaitlistResult)) next = r as WaitlistResult;
    } catch {
      // Offline, or an answer that isn't JSON: both read as "couldn't reach the list".
    }
    setPending(false);
    setResult(next);
    // The form is about to hide; keep keyboard focus on the answer rather than dropping it on the page.
    if (isDone(next)) requestAnimationFrame(() => message.current?.focus({ preventScroll: true }));
  }

  return (
    <div className={`wl${done ? " is-done" : ""}${result && !done ? " is-wrong" : ""}`}>
      <form className="wl-form" method="post" action="/api/waitlist" onSubmit={submit} aria-hidden={done || undefined}>
        <label className="sr-only" htmlFor={id}>Email address</label>
        <div className="wl-row">
          <input
            id={id}
            className="wl-input"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            disabled={done}
            aria-invalid={result === "invalid" || undefined}
          />
          <button type="submit" className="btn wl-btn" disabled={pending || done}>
            {pending ? "Joining…" : "Notify me"}
          </button>
        </div>
        <div className="wl-trap" aria-hidden="true">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        </div>
      </form>
      <p ref={message} className="wl-msg" role="status" aria-live="polite" tabIndex={-1}>
        {result && <span key={result}>{MESSAGES[result]}</span>}
      </p>
      <p className="wl-note">Kept by Buttondown. Unsubscribe in one click. <Link href="/privacy" className="wl-link">Privacy</Link></p>
    </div>
  );
}
