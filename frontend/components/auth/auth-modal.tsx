"use client";

import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { useEffect, useMemo, useState } from "react";

import { auth, hasFirebaseConfig } from "@/lib/firebase";
import { useUIStore } from "@/store/ui";

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function AuthModal() {
  const authModalOpen = useUIStore((s) => s.authModalOpen);
  const authMode = useUIStore((s) => s.authMode);
  const closeAuth = useUIStore((s) => s.closeAuth);
  const openAuth = useUIStore((s) => s.openAuth);
  const toggleAuthMode = useUIStore((s) => s.toggleAuthMode);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authModalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [authModalOpen]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAuth();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen, closeAuth]);

  useEffect(() => {
    if (!authModalOpen) {
      setEmail("");
      setPassword("");
      setError(null);
      setSubmitting(false);
    }
  }, [authModalOpen]);

  const title = useMemo(() => (authMode === "login" ? "Welcome Back" : "Create Account"), [authMode]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!auth || !hasFirebaseConfig) {
      setError("Firebase config is missing in .env.local.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (authMode === "login") {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      }
      closeAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!authModalOpen) return null;

  return (
    <div className="ym-modal-overlay" onClick={closeAuth}>
      <div className="ym-auth-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Authentication">
        <div className="ym-auth-head">
          <h2>{title}</h2>
          <button type="button" className="ym-icon-btn" onClick={closeAuth} aria-label="Close authentication modal">
            Close
          </button>
        </div>

        <div className="ym-auth-tabs">
          <button type="button" className={`ym-chip ${authMode === "login" ? "ym-chip-active" : ""}`} onClick={() => openAuth("login")}>
            Login
          </button>
          <button type="button" className={`ym-chip ${authMode === "signup" ? "ym-chip-active" : ""}`} onClick={() => openAuth("signup")}>
            Signup
          </button>
        </div>

        <form className="ym-auth-form" onSubmit={onSubmit}>
          <label className="ym-auth-label">
            Email
            <input
              className="ym-search-input"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="ym-auth-label">
            Password
            <input
              className="ym-search-input"
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
          </label>

          {error && <p className="ym-auth-error">{error}</p>}

          <button className="ym-auth-submit" type="submit" disabled={submitting}>
            {submitting ? (
              <span className="ym-auth-submit-content">
                <span className="ym-spinner" />
                Processing
              </span>
            ) : authMode === "login" ? (
              "Sign in"
            ) : (
              "Create account"
            )}
          </button>

          <button type="button" className="ym-auth-switch" onClick={toggleAuthMode} disabled={submitting}>
            {authMode === "login" ? "Need an account? Signup" : "Have an account? Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
