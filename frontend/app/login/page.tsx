"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, hasFirebaseConfig } from "@/lib/firebase";

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateEmail(email)) {
      setMessage("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }
    if (!auth || !hasFirebaseConfig) {
      setMessage("Firebase config missing. Set NEXT_PUBLIC_FIREBASE_* in .env.local.");
      return;
    }

    setSubmitting(true);
    setMessage("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setMessage("Signed in.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-6">
      <h1 className="mb-4 text-xl font-semibold">Login</h1>
      <form className="space-y-3" onSubmit={onSubmit}>
        <input className="w-full rounded-lg border border-[var(--ym-border)] bg-[var(--ym-surface-2)] p-2 text-[var(--ym-text)]" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={submitting} />
        <input className="w-full rounded-lg border border-[var(--ym-border)] bg-[var(--ym-surface-2)] p-2 text-[var(--ym-text)]" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={submitting} />
        <button className="rounded-lg bg-[var(--ym-accent)] px-4 py-2 font-medium text-white disabled:opacity-70" type="submit" disabled={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
      {message && <p className="mt-3 text-sm text-[var(--ym-muted)]">{message}</p>}
    </div>
  );
}
