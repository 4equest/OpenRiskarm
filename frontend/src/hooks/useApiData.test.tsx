import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from 'vitest'; // viをインポート
import { useApiData } from './useApiData';
import { AuthProvider, useAuth } from '../utils/auth'; // useAuthをインポート
import { server } from '../mocks/server';
import { http, HttpResponse } from 'msw';
import { BrowserRouter } from 'react-router-dom';

// MSWサーバーのセットアップ
beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
  vi.clearAllMocks(); // vi.fn()のモックをクリア
});
afterAll(() => server.close());

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <BrowserRouter>
    <AuthProvider>{children}</AuthProvider>
  </BrowserRouter>
);

describe('useApiData', () => {
  it('fetches data successfully', async () => {
    const mockData = { message: 'Success!' };
    server.use(
      http.get('http://localhost:5000/api/test-data', () => {
        return HttpResponse.json(mockData, { status: 200 });
      })
    );
    localStorage.setItem('token', 'mock-jwt-token');
    localStorage.setItem('isAdmin', 'false');
    localStorage.setItem('currentUserId', '1');

    const { result } = renderHook(() => useApiData({
      fetchFunction: async (token) => {
        const response = await fetch('http://localhost:5000/api/test-data', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Failed to fetch');
        return response.json();
      },
    }), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(mockData));
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('handles fetch error', async () => {
    server.use(
      http.get('http://localhost:5000/api/test-data', () => {
        return HttpResponse.json({ message: 'Not Found' }, { status: 404 });
      })
    );
    localStorage.setItem('token', 'mock-jwt-token');
    localStorage.setItem('isAdmin', 'false');
    localStorage.setItem('currentUserId', '1');

    const { result } = renderHook(() => useApiData({
      fetchFunction: async (token) => {
        const response = await fetch('http://localhost:5000/api/test-data', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('データの取得に失敗しました。');
        return response.json();
      },
    }), { wrapper });

    await waitFor(() => expect(result.current.error).toBe('データの取得に失敗しました。'));
    expect(result.current.data).toBeUndefined();
    expect(result.current.loading).toBe(false);
  });

  it('does not fetch if skip is true', async () => {
    const mockFetchFunction = vi.fn();

    const { result } = renderHook(() => useApiData({
      fetchFunction: mockFetchFunction,
      skip: true,
    }), { wrapper });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeUndefined();
    expect(result.current.error).toBeNull();
    expect(mockFetchFunction).not.toHaveBeenCalled();
  });

  it('refetches data on demand', async () => {
    let callCount = 0;
    server.use(
      http.get('http://localhost:5000/api/refetch-data', () => {
        callCount++;
        return HttpResponse.json({ count: callCount }, { status: 200 });
      })
    );
    localStorage.setItem('token', 'mock-jwt-token');
    localStorage.setItem('isAdmin', 'false');
    localStorage.setItem('currentUserId', '1');

    const { result } = renderHook(() => useApiData({
      fetchFunction: async (token) => {
        const response = await fetch('http://localhost:5000/api/refetch-data', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Failed to fetch');
        return response.json();
      },
    }), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual({ count: 1 }));

    await result.current.refetch();

    await waitFor(() => expect(result.current.data).toEqual({ count: 2 }));
  });

  it('handles unauthenticated state', async () => {
    localStorage.clear();

    const mockFetchFunction = vi.fn();

    const { result } = renderHook(() => useApiData({
      fetchFunction: mockFetchFunction,
    }), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    
    expect(result.current.data).toBeUndefined();
    // 認証されていない場合、useApiDataはエラーをセットする前に早期リターンするため、errorはnullのまま
    expect(result.current.error).toBeNull();
    expect(mockFetchFunction).not.toHaveBeenCalled();
  });
});
