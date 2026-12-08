export class RequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`/api${path}`, {
      ...options,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...options.headers },
      signal: options.signal ?? controller.signal,
    });
    const body = await response.json();
    if (!response.ok) {
      if (response.status === 401 && !path.startsWith('/auth/'))
        window.dispatchEvent(new Event('session-expired'));
      throw new RequestError(
        body.error?.message ?? 'Request failed.',
        response.status,
        body.error?.code,
        body.error?.details,
      );
    }
    return body.data;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError')
      throw new Error('The request timed out. Please try again.');
    throw new Error('Unable to reach the server. Check your connection and retry.');
  } finally {
    clearTimeout(timeout);
  }
}
export const send = (method: string, body?: unknown) => ({
  method,
  ...(body ? { body: JSON.stringify(body) } : {}),
});
export const queryString = (values: Record<string, string | number | undefined>) =>
  new URLSearchParams(
    Object.entries(values)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => [k, String(v)]),
  ).toString();
