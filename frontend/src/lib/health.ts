export type HealthStatus = 'loading' | 'connected' | 'error';

const DEFAULT_API_URL = 'http://localhost:3001';

export function getApiUrl(): string {
  return import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
}

export async function fetchHealth(signal?: AbortSignal): Promise<boolean> {
  const response = await fetch(`${getApiUrl()}/health`, signal ? { signal } : undefined);

  if (!response.ok) {
    return false;
  }

  const body: unknown = await response.json();
  return isHealthResponse(body);
}

function isHealthResponse(body: unknown): body is { status: 'ok' } {
  return (
    typeof body === 'object' &&
    body !== null &&
    'status' in body &&
    (body as { status: unknown }).status === 'ok'
  );
}
