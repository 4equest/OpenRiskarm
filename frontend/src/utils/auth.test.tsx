import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from 'vitest';
import { BrowserRouter, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { server } from '../mocks/server';
import { http, HttpResponse } from 'msw';

// useNavigateをモック
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// MSWサーバーのセットアップ
beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  localStorage.clear(); // 各テストの後にlocalStorageをクリア
  mockNavigate.mockClear(); // useNavigateのモックをクリア
});
afterAll(() => server.close());

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <BrowserRouter>
    <AuthProvider>{children}</AuthProvider>
  </BrowserRouter>
);

describe('useAuth', () => {
  it('initializes with isAuthenticated false if no token in localStorage', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.currentUserId).toBe(null);
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/login')); // 非同期リダイレクトを待つ
  });

  it('initializes with isAuthenticated true if valid token in localStorage', async () => {
    localStorage.setItem('token', 'mock-jwt-token');
    localStorage.setItem('isAdmin', 'false');
    localStorage.setItem('currentUserId', '1');

    // window.location.pathnameをモックして、リダイレクトがトリガーされるようにする
    Object.defineProperty(window, 'location', {
      value: {
        pathname: '/login',
      },
      writable: true,
    });

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true)); // isAuthenticatedがtrueになるのを待つ
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.currentUserId).toBe(1);
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/domains')); // 非同期リダイレクトを待つ
  });

  it('calls logout if token is invalid during initialization', async () => {
    localStorage.setItem('token', 'invalid-token');
    localStorage.setItem('isAdmin', 'false');
    localStorage.setItem('currentUserId', '1');

    server.use(
      http.get('http://localhost:5000/api/check_auth', () => {
        return HttpResponse.json({ msg: 'Token is invalid' }, { status: 401 });
      })
    );

    const { result } = renderHook(() => useAuth(), { wrapper });
    
    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(false);
    });
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/login'));
  });

  it('login sets authentication state and navigates to /domains', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false)); // 初期ロード完了を待つ

    server.use(
      http.post('/api/login', () => {
        return HttpResponse.json({ access_token: 'new-token', user_id: 1, is_admin: false }, { status: 200 });
      })
    );

    await result.current.login('new-token', false, 1);

    await waitFor(() => { // 状態更新とリダイレクトを待つ
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isAdmin).toBe(false);
      expect(result.current.currentUserId).toBe(1);
      expect(localStorage.getItem('token')).toBe('new-token');
      expect(localStorage.getItem('isAdmin')).toBe('false');
      expect(localStorage.getItem('currentUserId')).toBe('1');
      expect(mockNavigate).toHaveBeenCalledWith('/domains');
    });
  });

  it('logout clears authentication state and navigates to /login', async () => {
    localStorage.setItem('token', 'mock-jwt-token');
    localStorage.setItem('isAdmin', 'true');
    localStorage.setItem('currentUserId', '2');

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false)); // 初期ロード完了を待つ
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true)); // ログイン状態であることを確認

    await result.current.logout();

    await waitFor(() => { // 状態更新とリダイレクトを待つ
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isAdmin).toBe(false);
      expect(result.current.currentUserId).toBe(null);
      expect(localStorage.getItem('token')).toBeNull();
      expect(localStorage.getItem('isAdmin')).toBeNull();
      expect(localStorage.getItem('currentUserId')).toBeNull();
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  it('checkAuth updates state based on API response', async () => {
    localStorage.setItem('token', 'mock-jwt-token');
    localStorage.setItem('isAdmin', 'true');
    localStorage.setItem('currentUserId', '2');

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false)); // 初期ロード完了を待つ

    // APIが成功応答を返すようにモック
    server.use(
      http.get('/api/check_auth', () => {
        return HttpResponse.json({ msg: 'Token is valid' }, { status: 200 });
      })
    );

    await result.current.checkAuth();
    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isAdmin).toBe(true);
      expect(result.current.currentUserId).toBe(2);
    });

    // APIが失敗応答を返すようにモック
    server.use(
      http.get('http://localhost:5000/api/check_auth', () => {
        return HttpResponse.json({ msg: 'Token is invalid' }, { status: 401 });
      })
    );

    await result.current.checkAuth();
    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isAdmin).toBe(false);
      expect(result.current.currentUserId).toBe(null);
    });
  });
});
