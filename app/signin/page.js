"use client";

/**
 * app/signin/page.js
 * -------------------
 * Sign In page — authenticates the user against Strapi and stores the returned
 * JWT in a cookie before redirecting to the Dashboard.
 *
 * API: POST http://localhost:1337/api/auth/local
 *      Body: { identifier, password }   (identifier = email or username)
 *
 * After success:
 *  - Calls AuthContext.login() which sets the cookie + React state.
 *  - Redirects to / (Dashboard).
 */

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Suspense } from "react";

const STRAPI_URL = "http://localhost:1337";

// Inner component that uses useSearchParams (must be wrapped in Suspense)
function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  // ── Form state ────────────────────────────────────────────────────────────
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  // Show a success banner if coming from the registration page
  const justRegistered = searchParams.get("registered") === "1";

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setApiError("");
  };

  const validate = () => {
    const errs = {};
    if (!form.identifier.trim()) errs.identifier = "Email or username is required.";
    if (!form.password) errs.password = "Password is required.";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${STRAPI_URL}/api/auth/local`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: form.identifier.trim(),
          password: form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error?.message || "Invalid credentials. Please try again.");
      }

      // data.jwt  — the JWT token
      // data.user — the Strapi user object
      login(data.jwt, data.user);

      // Redirect to the originally requested page or Dashboard
      const redirectTo = searchParams.get("from") || "/";
      router.push(redirectTo);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-8">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-500/20 border border-blue-400/30 mb-4">
              <svg className="w-7 h-7 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white">Welcome back</h1>
            <p className="text-slate-400 text-sm mt-1">Sign in to your SaralTech account</p>
          </div>

          {/* Registration success banner */}
          {justRegistered && (
            <div className="mb-4 p-3 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-sm flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Account created! You can now sign in.
            </div>
          )}

          {/* API-level error banner */}
          {apiError && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Identifier (email or username) */}
            <div>
              <label htmlFor="signin-identifier" className="block text-sm font-medium text-slate-300 mb-1.5">
                Email or Username
              </label>
              <input
                id="signin-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                value={form.identifier}
                onChange={handleChange}
                placeholder="john@example.com"
                className={`w-full px-4 py-2.5 rounded-lg bg-white/5 border text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition
                  ${errors.identifier ? "border-red-500 focus:ring-red-500/30" : "border-white/10 focus:ring-blue-500/30 focus:border-blue-500/50"}`}
              />
              {errors.identifier && (
                <p className="mt-1 text-xs text-red-400">{errors.identifier}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="signin-password" className="block text-sm font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                id="signin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className={`w-full px-4 py-2.5 rounded-lg bg-white/5 border text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition
                  ${errors.password ? "border-red-500 focus:ring-red-500/30" : "border-white/10 focus:ring-blue-500/30 focus:border-blue-500/50"}`}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password}</p>
              )}
            </div>

            {/* Submit */}
            <button
              id="signin-submit"
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white font-semibold transition-all duration-200 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          {/* Footer link */}
          <p className="mt-6 text-center text-sm text-slate-400">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

// Wrap in Suspense because useSearchParams requires it in Next.js 14 App Router
export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-900" />}>
      <SignInForm />
    </Suspense>
  );
}
