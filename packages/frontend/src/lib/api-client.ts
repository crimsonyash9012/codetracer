/**
 * API client utilities for making authenticated requests to the backend.
 *
 * All requests automatically include credentials (cookies) and handle
 * common error cases like 401 Unauthorized.
 */

export let API_BASE_URL = import.meta.env.VITE_API_URL;

if (!API_BASE_URL) {
  // In production, we assume same-origin if no URL provided
  API_BASE_URL = '';
}

// Ensure API_BASE_URL is absolute if it looks like a domain (no protocol and doesn't start with /)
if (API_BASE_URL && !API_BASE_URL.startsWith('http') && !API_BASE_URL.startsWith('/')) {
  API_BASE_URL = `https://${API_BASE_URL}`;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions extends RequestInit {
  // Additional options can be added here
}

/**
 * Include stored JWT as Authorization header for cross-browser compatibility.
 * Safari (ITP) and Firefox (ETP) block cross-site cookies from railway.app when
 * the page is on vercel.app, even with sameSite=none. The localStorage token +
 * Bearer header is the universal fallback.
 */
export function authHeader(): Record<string, string> {
  const localToken = localStorage.getItem('auth-token');
  return localToken ? { Authorization: `Bearer ${localToken}` } : {};
}

/**
 * Make an authenticated API request.
 *
 * Automatically includes credentials (cookies) and handles JSON responses.
 * Throws ApiError on non-2xx responses.
 */
export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    credentials: 'include', // Also send cookies for Chrome (still works there)
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let errorData: unknown;
    try {
      errorData = await response.json();
    } catch {
      errorData = await response.text();
    }

    throw new ApiError(
      `API request failed: ${response.status} ${response.statusText}`,
      response.status,
      errorData
    );
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

/**
 * Convenience methods for common HTTP verbs
 */
export const api = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    }),

  patch: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }),

  delete: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),
};
