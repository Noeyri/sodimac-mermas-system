import type { ApiErrorPayload } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api').replace(/\/$/, '');
const API_ORIGIN = new URL(API_BASE_URL).origin;
const TOKEN_KEY = 'sodimac_mermas_token';

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

export function getToken(): string | null {
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/uploads/evidencias/${path}`}`;
}

function getErrorMessage(payload: unknown, fallback: string): { message: string; fields?: Record<string, string> } {
  if (!payload || typeof payload !== 'object') return { message: fallback };
  const error = payload as ApiErrorPayload;
  const fields = error.campos;
  const fieldMessages = fields ? Object.values(fields).filter(Boolean).join(' · ') : '';
  return {
    message: fieldMessages || error.mensaje || error.error || fallback,
    fields,
  };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (response.status === 401 && path !== '/auth/login') {
    clearToken();
    window.dispatchEvent(new CustomEvent('sodimac:unauthorized'));
  }
  if (response.status === 403) {
    window.dispatchEvent(new CustomEvent('sodimac:forbidden'));
  }
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const { message, fields } = getErrorMessage(payload, `Error de solicitud (${response.status})`);
    throw new ApiError(message, response.status, fields);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) }),
  download: async (path: string): Promise<Blob> => {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(`${API_BASE_URL}${path}`, { headers });
    if (response.status === 401) {
      clearToken();
      window.dispatchEvent(new CustomEvent('sodimac:unauthorized'));
    }
    if (response.status === 403) window.dispatchEvent(new CustomEvent('sodimac:forbidden'));
    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null);
      const { message, fields } = getErrorMessage(payload, `Error de descarga (${response.status})`);
      throw new ApiError(message, response.status, fields);
    }
    return response.blob();
  },
};
