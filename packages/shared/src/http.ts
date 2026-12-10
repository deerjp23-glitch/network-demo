import type { ApiResponse, AppError } from './types';

export interface HttpClientOptions {
  baseURL: string;
  /** 注入 fetch，便于测试与 SSR */
  fetchImpl?: typeof fetch;
  headers?: Record<string, string>;
}

export class HttpError extends Error implements AppError {
  readonly code: number;
  override readonly cause?: unknown;

  constructor(code: number, message: string, cause?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.code = code;
    this.cause = cause;
  }
}

export interface HttpClient {
  get<T>(path: string, init?: RequestInit): Promise<T>;
  post<T>(path: string, body?: unknown, init?: RequestInit): Promise<T>;
}

/** 约定：code === 0 表示成功，其余抛 HttpError */
export function createHttpClient(options: HttpClientOptions): HttpClient {
  const { baseURL, fetchImpl = fetch, headers = {} } = options;

  const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const response = await fetchImpl(`${baseURL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...headers, ...init.headers },
    });
    if (!response.ok) throw new HttpError(response.status, `HTTP ${response.status}`);
    const payload = (await response.json()) as ApiResponse<T>;
    if (payload.code !== 0) throw new HttpError(payload.code, payload.message);
    return payload.data;
  };

  return {
    get: (path, init) => request(path, { ...init, method: 'GET' }),
    post: (path, body, init) =>
      request(path, { ...init, method: 'POST', body: JSON.stringify(body ?? null) }),
  };
}
