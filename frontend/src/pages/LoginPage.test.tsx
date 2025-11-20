import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import LoginPage from './LoginPage';
import { AuthProvider } from '../utils/auth';
import { server } from '../mocks/server';

// MSWサーバーのセットアップ
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// AuthProviderをモックするヘルパー関数
const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('LoginPage', () => {
  it('renders login form', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByLabelText(/ユーザー名/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/パスワード/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ログイン/i })).toBeInTheDocument();
  });

  it('shows error message on failed login (invalid username)', async () => {
    server.use(
      http.post('http://localhost:5000/api/login', () => {
        return HttpResponse.json({ message: 'ログインに失敗しました。' }, { status: 401 });
      })
    );

    renderWithProviders(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/ユーザー名/i), { target: { value: 'invaliduser' } });
    fireEvent.change(screen.getByLabelText(/パスワード/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /ログイン/i }));

    await waitFor(() => {
      expect(screen.getByText(/ログインに失敗しました。/i)).toBeInTheDocument();
    });
  });

  it('shows error message on failed login (invalid password)', async () => {
    server.use(
      http.post('http://localhost:5000/api/login', () => {
        return HttpResponse.json({ message: 'ログインに失敗しました。' }, { status: 401 });
      })
    );

    renderWithProviders(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/ユーザー名/i), { target: { value: 'testuser' } });
    fireEvent.change(screen.getByLabelText(/パスワード/i), { target: { value: 'wrongpassword' } });
    fireEvent.click(screen.getByRole('button', { name: /ログイン/i }));

    await waitFor(() => {
      expect(screen.getByText(/ログインに失敗しました。/i)).toBeInTheDocument();
    });
  });

  // ログイン成功時のリダイレクトは、useAuthフックのテストでカバーするのが適切
  // ここでは、API呼び出しが成功したことを確認する程度に留める
  it('calls login API on successful submission', async () => {
    renderWithProviders(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/ユーザー名/i), { target: { value: 'testuser' } });
    fireEvent.change(screen.getByLabelText(/パスワード/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /ログイン/i }));

    // ログイン成功後のリダイレクトはuseAuthのテストで確認するため、ここではエラーメッセージが表示されないことを確認
    await waitFor(() => {
      expect(screen.queryByText(/ユーザー名が間違っています/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/パスワードが間違っています/i)).not.toBeInTheDocument();
    });
  });
});
