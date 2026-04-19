"use client";

/**
 * AuthContext.js
 * ---------------
 * Provides a global authentication context that stores the JWT token and the
 * logged-in user object.  Components call `useAuth()` to access or mutate auth
 * state without prop-drilling.
 *
 * Storage strategy:
 *  - JWT is persisted in a browser cookie (`jwt`) via js-cookie so that
 *    Next.js middleware can read it on the edge and protect routes.
 *  - The user object is kept in React state (in-memory); it is re-hydrated
 *    from the `/api/users/me` endpoint when the app first mounts.
 */

import { createContext, useContext, useState, useEffect } from "react";
import Cookies from "js-cookie";

// ─── Constants ────────────────────────────────────────────────────────────────
const STRAPI_URL = "http://localhost:1337";
const COOKIE_NAME = "jwt";
const COOKIE_OPTIONS = {
  expires: 7,        // 7 days
  sameSite: "Lax",
  secure: false,     // set true in production (HTTPS)
};

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

/**
 * AuthProvider wraps the entire application (added in app/layout.js).
 * It exposes:
 *   - jwt      : string | null
 *   - user     : object | null
 *   - loading  : boolean  (true while hydrating from cookie on mount)
 *   - login()  : saves jwt + user into state and cookie
 *   - logout() : clears state and cookie, redirects to /signin
 */
export function AuthProvider({ children }) {
  const [jwt, setJwt]     = useState(null);
  const [user, setUser]   = useState(null);
  const [loading, setLoading] = useState(true); // hydrating from cookie

  // ── Hydrate session on first render ───────────────────────────────────────
  useEffect(() => {
    const savedJwt = Cookies.get(COOKIE_NAME);
    if (!savedJwt) {
      setLoading(false);
      return;
    }

    // Validate the saved token by fetching the current user profile
    fetch(`${STRAPI_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${savedJwt}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Token invalid");
        return res.json();
      })
      .then((userData) => {
        setJwt(savedJwt);
        setUser(userData);
      })
      .catch(() => {
        // Token is stale / invalid — clear it
        Cookies.remove(COOKIE_NAME);
      })
      .finally(() => setLoading(false));
  }, []);

  /**
   * Call this after a successful sign-in or sign-up.
   * @param {string} token   - Strapi JWT
   * @param {object} userData - Strapi user object
   */
  const login = (token, userData) => {
    Cookies.set(COOKIE_NAME, token, COOKIE_OPTIONS);
    setJwt(token);
    setUser(userData);
  };

  /**
   * Clears auth state and the cookie.
   * The caller is responsible for redirecting the user.
   */
  const logout = () => {
    Cookies.remove(COOKIE_NAME);
    setJwt(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ jwt, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Convenience hook — throws if used outside <AuthProvider>.
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
