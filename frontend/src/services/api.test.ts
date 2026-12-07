import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, clearToken, getToken, setToken } from './api';

describe('api client', () => {
  afterEach(() => {
    clearToken();
    vi.restoreAllMocks();
  });

  it('adds the stored JWT as a Bearer authorization header', async () => {
    setToken('signed-token');
    const fetchMock = vi.spyOn(window, 'fetch').mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }));

    await api.get('/productos');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/productos',
      expect.objectContaining({ headers: expect.objectContaining({}) }),
    );
    const requestInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect(new Headers(requestInit.headers).get('Authorization')).toBe('Bearer signed-token');
  });

  it('clears an expired JWT and announces unauthorized responses', async () => {
    setToken('expired-token');
    const onUnauthorized = vi.fn();
    window.addEventListener('sodimac:unauthorized', onUnauthorized);
    vi.spyOn(window, 'fetch').mockResolvedValue(new Response(JSON.stringify({ mensaje: 'Sesión expirada' }), { status: 401 }));

    await expect(api.get('/auth/me')).rejects.toMatchObject({ status: 401 });

    expect(getToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledOnce();
    window.removeEventListener('sodimac:unauthorized', onUnauthorized);
  });

  it('surfaces forbidden responses without discarding the active JWT', async () => {
    setToken('valid-token');
    const onForbidden = vi.fn();
    window.addEventListener('sodimac:forbidden', onForbidden);
    vi.spyOn(window, 'fetch').mockResolvedValue(new Response(JSON.stringify({ mensaje: 'Sin permisos' }), { status: 403 }));

    await expect(api.get('/reposicion/alertas')).rejects.toMatchObject({ status: 403, message: 'Sin permisos' });

    expect(getToken()).toBe('valid-token');
    expect(onForbidden).toHaveBeenCalledOnce();
    window.removeEventListener('sodimac:forbidden', onForbidden);
  });
});
