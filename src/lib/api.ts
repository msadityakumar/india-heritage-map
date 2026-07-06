const API_BASE = import.meta.env.VITE_API_URL ?? "";

// credentials: "include" so the sid session cookie travels even when the
// API is on a different origin in production (VITE_API_URL).
export function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${API_BASE}${path}`, { credentials: "include", ...init });
}
