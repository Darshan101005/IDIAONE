export class RequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

type CacheRecord = { data: unknown; storedAt: number };
const swrCache = new Map<string, CacheRecord>();
const MAX_CLIENT_CACHE = 80;

export function getCachedResource<T>(path: string, maxAgeMs = 300_000): { data: T; fresh: boolean } | null {
  const hit = swrCache.get(path);
  if (!hit) return null;
  const age = Date.now() - hit.storedAt;
  if (age > maxAgeMs) {
    swrCache.delete(path);
    return null;
  }
  return { data: hit.data as T, fresh: age < 15_000 };
}

export function setCachedResource(path: string, data: unknown) {
  if (swrCache.has(path)) swrCache.delete(path);
  else if (swrCache.size >= MAX_CLIENT_CACHE) {
    const oldest = swrCache.keys().next().value;
    if (oldest !== undefined) swrCache.delete(oldest);
  }
  swrCache.set(path, { data, storedAt: Date.now() });
}

export function clearClientCache() {
  swrCache.clear();
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: {
      ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers ?? {}),
    },
    ...options,
  });
  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok || !payload?.success) {
    const code = payload?.error?.code ?? 'REQUEST_FAILED';
    if (response.status === 401 && path !== '/auth/me' && !path.startsWith('/auth/login')) {
      clearClientCache();
      window.dispatchEvent(new Event('session-expired'));
    }
    throw new RequestError(
      response.status,
      code,
      payload?.error?.message ?? 'Unable to complete your request right now.',
      payload?.error?.details,
    );
  }
  if (method !== 'GET') {
    clearClientCache();
  }
  return payload.data as T;
}

export const send = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
});

export async function uploadFile<T>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.append('file', file);
  return api<T>(path, { method: 'POST', body: form });
}

export function queryString(params: Record<string, string | number | boolean | undefined>) {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v !== undefined) out.set(k, String(v));
  }
  return out.toString();
}
