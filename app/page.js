"use client";

/**
 * app/page.js  — Dashboard (protected route)
 * -------------------------------------------
 * The main authenticated view. Protected by middleware.js.
 *
 * Features:
 *  1. Fetch   — Load all todos for the logged-in user on mount.
 *  2. Create  — POST a new todo with the user's ID in the request body.
 *  3. Toggle  — Click a todo checkbox/row to toggle `isCompleted` via PUT.
 *  4. Delete  — Remove a todo via DELETE request.
 *  5. Logout  — Clear the JWT cookie and redirect to /signin.
 *
 * API base: http://localhost:1337
 * All requests carry Authorization: Bearer <jwt> header.
 */

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const STRAPI_URL = "http://localhost:1337";

export default function DashboardPage() {
  const router = useRouter();
  const { jwt, user, loading: authLoading, logout } = useAuth();

  // ── Local state ───────────────────────────────────────────────────────────
  const [todos, setTodos]           = useState([]);
  const [newTitle, setNewTitle]     = useState("");
  const [fetchLoading, setFetchLoading] = useState(true);
  const [createLoading, setCreateLoading] = useState(false);
  const [error, setError]           = useState("");
  // Track individual todo IDs that are being mutated (for loading spinners)
  const [mutatingIds, setMutatingIds] = useState(new Set());

  // ── Fetch todos ───────────────────────────────────────────────────────────
  const fetchTodos = useCallback(async () => {
    if (!jwt) return;
    setFetchLoading(true);
    setError("");
    try {
      /**
       * We populate the `user` relation so we can filter client-side
       * (Strapi v5 returns all todos the authenticated user owns when
       *  using the relation filter — alternatively filter by user id).
       *
       * To filter server-side use:
       *   ?filters[user][id][$eq]=<userId>&populate=user
       */
      const res = await fetch(
        `${STRAPI_URL}/api/todos?populate=user&filters[user][id][$eq]=${user?.id}`,
        { headers: { Authorization: `Bearer ${jwt}` } }
      );
      const resData = await res.json();
      if (!res.ok) {
        console.error("Strapi fetch error:", resData);
        throw new Error(resData?.error?.message || "Failed to fetch todos.");
      }
      setTodos(resData.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchLoading(false);
    }
  }, [jwt, user]);

  useEffect(() => {
    if (!authLoading && jwt) {
      fetchTodos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, jwt]);

  // ── Create todo ───────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;

    setCreateLoading(true);
    setError("");
    try {
      const res = await fetch(`${STRAPI_URL}/api/todos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({
          data: {
            title,
            isCompleted: false,
            user: user?.id, // attach the relation
          },
        }),
      });
      if (!res.ok) throw new Error("Failed to create todo.");
      setNewTitle("");
      await fetchTodos(); // re-fetch to include new item
    } catch (err) {
      setError(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  // ── Toggle isCompleted ────────────────────────────────────────────────────
  const handleToggle = async (todo) => {
    const id = todo.id;
    setMutatingIds((prev) => new Set(prev).add(id));
    setError("");
    try {
      const res = await fetch(`${STRAPI_URL}/api/todos/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({
          data: { isCompleted: !todo.isCompleted },
        }),
      });
      if (!res.ok) throw new Error("Failed to update todo.");
      // Optimistic update — flip locally without a full re-fetch
      setTodos((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, isCompleted: !t.isCompleted } : t
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setMutatingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // ── Delete todo ───────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    setMutatingIds((prev) => new Set(prev).add(id));
    setError("");
    try {
      const res = await fetch(`${STRAPI_URL}/api/todos/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${jwt}` },
      });
      if (!res.ok) throw new Error("Failed to delete todo.");
      // Remove from local state immediately
      setTodos((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setMutatingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // ── Logout ────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    logout();
    router.push("/signin");
  };

  // ── Auth hydration guard ──────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <svg className="animate-spin h-8 w-8 text-blue-400" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>
    );
  }

  // Stats for the header cards
  const total     = todos.length;
  const completed = todos.filter((t) => t.isCompleted).length;
  const pending   = total - completed;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* ── Top Nav ──────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-10 bg-slate-900/80 backdrop-blur-lg border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <span className="font-bold text-white text-lg">SaralTech</span>
          </div>

          <div className="flex items-center gap-3">
            {/* User badge */}
            <span className="hidden sm:inline-flex items-center gap-1.5 text-sm text-slate-300 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              <svg className="w-3.5 h-3.5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {user?.username || user?.email || "User"}
            </span>

            {/* Logout */}
            <button
              id="logout-btn"
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1 rounded-full transition-all"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* ── Page Content ─────────────────────────────────────────────────── */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Stats Bar */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: "Total", value: total, color: "blue" },
            { label: "Pending", value: pending, color: "amber" },
            { label: "Done", value: completed, color: "emerald" },
          ].map(({ label, value, color }) => (
            <div key={label}
              className="bg-white/5 border border-white/10 rounded-xl p-4 text-center backdrop-blur-sm">
              <p className={`text-2xl font-bold text-${color}-400`}>{value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Error banner */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* ── Create Todo form ─────────────────────────────────────────── */}
        <form
          onSubmit={handleCreate}
          className="flex gap-3 mb-6"
        >
          <input
            id="new-todo-input"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="What needs to be done?"
            className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition"
          />
          <button
            id="create-todo-btn"
            type="submit"
            disabled={createLoading || !newTitle.trim()}
            className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/40 disabled:cursor-not-allowed text-white font-semibold transition-all flex items-center gap-2 whitespace-nowrap"
          >
            {createLoading ? (
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
            )}
            Add Todo
          </button>
        </form>

        {/* ── Todo List ─────────────────────────────────────────────────── */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {/* List header */}
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-semibold text-white text-sm">My Todos</h2>
            {!fetchLoading && (
              <span className="text-xs text-slate-400">{total} item{total !== 1 ? "s" : ""}</span>
            )}
          </div>

          {/* Loading skeleton */}
          {fetchLoading ? (
            <div className="divide-y divide-white/5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="px-5 py-4 flex items-center gap-4 animate-pulse">
                  <div className="w-5 h-5 rounded bg-white/10 shrink-0" />
                  <div className="flex-1 h-3 rounded bg-white/10" />
                  <div className="w-8 h-8 rounded-lg bg-white/10" />
                </div>
              ))}
            </div>
          ) : todos.length === 0 ? (
            /* Empty state */
            <div className="py-16 text-center">
              <svg className="w-12 h-12 text-slate-600 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-slate-400 font-medium">No todos yet</p>
              <p className="text-slate-500 text-sm mt-1">Add one above to get started!</p>
            </div>
          ) : (
            /* Todo items */
            <ul className="divide-y divide-white/5">
              {todos.map((todo) => {
                const isMutating = mutatingIds.has(todo.id);
                return (
                  <li
                    key={todo.id}
                    className="px-5 py-4 flex items-center gap-4 group hover:bg-white/3 transition-colors"
                  >
                    {/* Checkbox / Toggle button */}
                    <button
                      id={`toggle-todo-${todo.id}`}
                      onClick={() => handleToggle(todo)}
                      disabled={isMutating}
                      aria-label={todo.isCompleted ? "Mark as incomplete" : "Mark as complete"}
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all disabled:opacity-50
                        ${todo.isCompleted
                          ? "bg-emerald-500 border-emerald-500"
                          : "border-slate-500 hover:border-blue-400"}`}
                    >
                      {todo.isCompleted && (
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    {/* Title */}
                    <span
                      className={`flex-1 text-sm transition-all ${
                        todo.isCompleted ? "line-through text-slate-500" : "text-slate-200"
                      }`}
                    >
                      {todo.title}
                    </span>

                    {/* Status badge */}
                    <span
                      className={`hidden sm:inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${
                        todo.isCompleted
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {todo.isCompleted ? "Done" : "Pending"}
                    </span>

                    {/* Delete button */}
                    <button
                      id={`delete-todo-${todo.id}`}
                      onClick={() => handleDelete(todo.id)}
                      disabled={isMutating}
                      aria-label="Delete todo"
                      className="w-8 h-8 rounded-lg bg-white/0 hover:bg-red-500/15 border border-transparent hover:border-red-500/30 flex items-center justify-center text-slate-500 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                    >
                      {isMutating ? (
                        <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Progress bar */}
        {total > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-400 mb-1.5">
              <span>Progress</span>
              <span>{Math.round((completed / total) * 100)}%</span>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${(completed / total) * 100}%` }}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
