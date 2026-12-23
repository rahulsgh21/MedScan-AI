import { apiUrl } from '../config';

/**
 * Normalize FastAPI `detail` (string | validation error array | object) to a user string.
 */
export function formatApiError(detail, fallback = 'Request failed') {
  if (detail == null || detail === '') return fallback;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const loc = Array.isArray(item.loc) ? item.loc.join('.') : '';
          const msg = item.msg || item.message || JSON.stringify(item);
          return loc ? `${loc}: ${msg}` : msg;
        }
        return String(item);
      })
      .filter(Boolean)
      .join('; ') || fallback;
  }
  if (typeof detail === 'object' && detail.message) return String(detail.message);
  try {
    return JSON.stringify(detail);
  } catch {
    return fallback;
  }
}

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

/**
 * Fetch wrapper with timeout and normalized errors.
 * @param {string} path - Absolute path starting with /
 * @param {RequestInit & { timeoutMs?: number }} [options]
 */
export async function apiFetch(path, options = {}) {
  const { timeoutMs = 30_000, signal, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch(apiUrl(path), {
      ...rest,
      signal: controller.signal,
    });
    const data = await parseJsonSafe(response);

    if (!response.ok) {
      const message = formatApiError(data?.detail, `Request failed (${response.status})`);
      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function healthCheck({ timeoutMs = 3000 } = {}) {
  return apiFetch('/health', { method: 'GET', timeoutMs });
}

export function uploadReport(file, { timeoutMs = 120_000, signal } = {}) {
  const formData = new FormData();
  formData.append('file', file);
  return apiFetch('/api/v1/reports/upload', {
    method: 'POST',
    body: formData,
    timeoutMs,
    signal,
  });
}

export function chatAboutReport({ reportId, message, history }, { timeoutMs = 60_000 } = {}) {
  return apiFetch('/api/v1/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      report_id: reportId,
      message,
      history,
    }),
    timeoutMs,
  });
}
