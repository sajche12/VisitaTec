export type UserRole = 'student' | 'coordinator' | 'admin';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  universityId: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface RegisterStudentInput {
  fullName: string;
  email: string;
  universityId: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const DEFAULT_API_URL = 'http://localhost:3001';

export function getApiUrl(): string {
  return import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseErrorBody(body: unknown, status: number): ApiError {
  if (isRecord(body)) {
    const message = typeof body.error === 'string' ? body.error : `HTTP ${status}`;
    const details = Array.isArray(body.details)
      ? body.details.filter(
          (detail): detail is ApiErrorDetail =>
            isRecord(detail) &&
            typeof detail.field === 'string' &&
            typeof detail.message === 'string',
        )
      : [];
    return new ApiError(status, message, details);
  }
  return new ApiError(status, `HTTP ${status}`);
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  });

  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = undefined;
    }
    throw parseErrorBody(body, response.status);
  }

  return (await response.json()) as T;
}

export function registerStudent(input: RegisterStudentInput): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function login(input: LoginInput): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchMe(token: string): Promise<AuthUser> {
  const body = await requestJson<{ user: AuthUser }>('/auth/me', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  return body.user;
}

export async function logout(): Promise<void> {
  await fetch(`${getApiUrl()}/auth/logout`, { method: 'POST' });
}
