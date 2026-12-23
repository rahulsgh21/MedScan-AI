/**
 * API base URL for MedScan backend.
 *
 * - Empty string (default): same-origin relative paths — works with Docker/nginx
 *   which proxies /api and /health to the backend.
 * - Dev with Vite proxy: leave empty and use vite.config.js proxy to :8000.
 * - Override: set VITE_API_BASE in frontend/.env (e.g. http://localhost:8000).
 */
export const API_BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/$/, "");

/** Build a full API URL from a path starting with /. */
export function apiUrl(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}
