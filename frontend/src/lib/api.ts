const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'vistar_auth_token';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ field: string; message: string }>;

  constructor(message: string, status: number, code = 'ERROR', details?: Array<{ field: string; message: string }>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  isFormData?: boolean;
  skipAuth?: boolean;
}

export async function apiRequest<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, isFormData = false, skipAuth = false } = options;
  const headers: Record<string, string> = {};

  if (!skipAuth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: isFormData ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Network-level failure: backend unreachable, wrong VITE_API_URL, or the
    // browser blocked the cross-origin request (CORS). The raw TypeError is
    // unhelpful, so surface an actionable message instead.
    throw new ApiError(
      `Cannot reach the TAPRATE API (${url}). Check that VITE_API_URL points to your backend (e.g. https://your-backend.vercel.app/api) and that the frontend's origin is listed in the backend's CORS_ORIGINS.`,
      0,
      'NETWORK_ERROR'
    );
  }

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && !skipAuth) {
      // Broadcast unauthorized event so AuthContext can reset cleanly
      window.dispatchEvent(new CustomEvent('vistar:unauthorized'));
    }
    throw new ApiError(
      payload?.message || 'Request failed. Please try again.',
      res.status,
      payload?.code || 'API_ERROR',
      payload?.details
    );
  }

  return payload;
}

export const api = {
  get: <T = any>(path: string, skipAuth = false) => apiRequest<T>(path, { method: 'GET', skipAuth }),
  post: <T = any>(path: string, body?: unknown, skipAuth = false) => apiRequest<T>(path, { method: 'POST', body, skipAuth }),
  patch: <T = any>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PATCH', body }),
  delete: <T = any>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
  upload: <T = any>(path: string, formData: FormData) =>
    apiRequest<T>(path, { method: 'POST', body: formData, isFormData: true }),
};
