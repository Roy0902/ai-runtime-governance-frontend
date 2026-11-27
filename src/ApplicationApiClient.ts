import type { Failure } from './api/Failure';

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors: { field: string; message: string }[];
  retryAfterSeconds: number | null;

  constructor(status: number, failure: Failure) {
    super(failure.message);
    this.status = status;
    this.code = failure.code;
    this.fieldErrors = failure.fieldErrors ?? [];
    this.retryAfterSeconds = failure.retryAfterSeconds ?? null;
  }
}

export interface ApiEnvelope<T> {
  CODE: string;
  MESSAGE: string;
  DATA: T;
}

export interface AuthErrorData {
  correlationId?: string | null;
  retryAfterSeconds?: number | null;
  fieldErrors?: { field: string; message: string }[] | null;
}

export class AuthApiError extends ApiError {
  constructor(status: number, envelope: ApiEnvelope<AuthErrorData | null>) {
    super(status, {
      code: envelope.CODE,
      message: envelope.MESSAGE,
      correlationId: envelope.DATA?.correlationId ?? '',
      retryAfterSeconds: envelope.DATA?.retryAfterSeconds ?? null,
      fieldErrors: envelope.DATA?.fieldErrors ?? null,
    });
  }
}

let csrfToken = '';

export function setCsrfToken(token: string): void {
  csrfToken = token;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function requestJson(
  path: string,
  options: RequestOptions,
): Promise<{ status: number; payload: unknown }> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};
  if (options.body !== undefined || ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers['Content-Type'] = 'application/json';
  }
  if (csrfToken && method !== 'GET') {
    headers['X-CSRF-Token'] = csrfToken;
  }
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  return { status: response.status, payload };
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { status, payload } = await requestJson(path, options);
  if (status === 204) {
    return undefined as T;
  }
  if (status < 200 || status >= 300) {
    throw new ApiError(status, payload as Failure);
  }
  return payload as T;
}

/**
 * Authentication endpoints use the shared CODE/MESSAGE/DATA envelope. The
 * caller receives DATA directly; failures become an ApiError subclass.
 */
export async function authRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { status, payload } = await requestJson(path, options);
  if (status === 204) {
    return undefined as T;
  }
  const envelope = payload as ApiEnvelope<T>;
  if (status < 200 || status >= 300) {
    throw new AuthApiError(status, envelope as ApiEnvelope<AuthErrorData | null>);
  }
  return envelope.DATA;
}
