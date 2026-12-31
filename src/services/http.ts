import axios from 'axios';

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL || 'https://api-staging.cover-and-all.hexacoder.co/api/v1';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface ValidationIssue {
  loc?: (string | number)[];
  msg?: string;
}

interface ApiErrorBody {
  detail?: unknown;
  code?: unknown;
}

/** The backend sends `detail` as a string for business errors, or a list for validation errors. */
function errorMessageFrom(body: unknown, fallback: string): string {
  const detail = (body as ApiErrorBody | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return (detail as ValidationIssue[])
      .map((issue) => `${issue.loc?.at(-1) ?? 'field'}: ${issue.msg ?? 'invalid value'}`)
      .join(', ');
  }
  return fallback;
}

const client = axios.create({ baseURL: API_BASE_URL });

client.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isCancel(error)) return Promise.reject(error);
  if (axios.isAxiosError(error) && error.response) {
    const { status, statusText, data } = error.response;
    const code = (data as ApiErrorBody | null)?.code;
    return Promise.reject(
      new ApiError(
        status,
        errorMessageFrom(data, statusText || `Request failed (${status})`),
        typeof code === 'string' ? code : undefined,
      ),
    );
  }
  return Promise.reject(
    new ApiError(0, `Cannot reach the server at ${API_BASE_URL}. Check that the backend is running.`),
  );
});

interface RequestOptions {
  params?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export async function get<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await client.get<T>(path, { params: options.params, signal: options.signal });
  return response.data;
}

export async function post<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  const response = await client.post<T>(path, body, { signal: options.signal, headers: options.headers });
  return response.data;
}

export async function del(path: string): Promise<void> {
  await client.delete(path);
}

export function isAbortError(error: unknown): boolean {
  return axios.isCancel(error);
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
