/**
 * Centralized Axios HTTP client configured from `VITE_API_BASE_URL` (ADR-018).
 * Automatically attaches Bearer JWT from storage and normalizes API errors into `ApiClientError`.
 */
import axios, { AxiosError } from 'axios';
import { type ApiErrorDetail, type ApiErrorPayload } from '../types/api';

export const AUTH_TOKEN_STORAGE_KEY = 'dokinta_auth_token';

/**
 * Resolves the API base URL so LAN devices (e.g., phones opening `http://192.168.x.x:5173`)
 * automatically target the host machine's LAN IP instead of their own `localhost`, while
 * leaving production URLs (e.g. Render) untouched.
 */
export function resolveApiBaseUrl(
  configuredUrl?: string,
  browserHostname?: string,
): string {
  const raw = configuredUrl || 'http://localhost:5001/api/v1';
  const currentHost =
    browserHostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');

  if (!currentHost || currentHost === 'localhost' || currentHost === '127.0.0.1') {
    return raw;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      parsed.hostname = currentHost;
      return parsed.toString().replace(/\/$/, '');
    }
  } catch {
    // Preserve relative paths (e.g. `/api/v1`) as-is.
  }

  return raw;
}

const baseURL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

/**
 * Typed frontend error matching Dokinta's `{ error: { code, message, details? } }` contract.
 */
export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach Bearer JWT dynamically on every outgoing request when available.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Convert Axios errors into predictable `ApiClientError` instances for React Query & forms.
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError) {
      const payload = error.response?.data as ApiErrorPayload | undefined;
      if (payload?.error) {
        return Promise.reject(
          new ApiClientError(
            error.response?.status ?? 500,
            payload.error.code,
            payload.error.message,
            payload.error.details,
          ),
        );
      }
      if (!error.response) {
        return Promise.reject(
          new ApiClientError(
            0,
            'NETWORK_ERROR',
            'Unable to reach the Dokinta server. Please check that the API is running and try again.',
          ),
        );
      }
    }
    return Promise.reject(
      new ApiClientError(500, 'UNKNOWN_ERROR', 'Something went wrong. Please try again.'),
    );
  },
);

/** Extracts a safe human-readable error message from any thrown error. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred.';
}
