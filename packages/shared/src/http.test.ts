import { describe, expect, it, vi } from 'vitest';
import { HttpError, createHttpClient } from './http';

const jsonResponse = (body: unknown, ok = true, status = 200) =>
  ({ ok, status, json: async () => body }) as unknown as Response;

describe('createHttpClient', () => {
  it('解包成功响应', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ code: 0, message: 'ok', data: { id: 1 } }));
    const client = createHttpClient({ baseURL: '/api', fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(client.get('/user')).resolves.toEqual({ id: 1 });
    expect(fetchImpl).toHaveBeenCalledWith('/api/user', expect.objectContaining({ method: 'GET' }));
  });

  it('业务码非 0 时抛 HttpError', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ code: 4001, message: '无权限', data: null }));
    const client = createHttpClient({ baseURL: '/api', fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(client.get('/user')).rejects.toBeInstanceOf(HttpError);
  });

  it('HTTP 状态非 2xx 时抛 HttpError', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, false, 500));
    const client = createHttpClient({ baseURL: '/api', fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(client.post('/user', { a: 1 })).rejects.toMatchObject({ code: 500 });
  });
});
