import React, { useState } from 'react';
import { useAuth } from '../utils/auth.tsx';
import { API_BASE_URL } from '../utils/constants.ts';
import ErrorMessage from '../components/ErrorMessage.tsx';
import Input from '../components/Input';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner.tsx';

const LoginPage: React.FC = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false); // ローディング状態を追加
    const { login } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(''); // Clear previous errors
        setLoading(true); // ローディング開始

        try {
            const response = await fetch(`${API_BASE_URL}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                setError(errorData.message || 'ログインに失敗しました。');
                return;
            }

            const { access_token, is_admin, user_id } = await response.json();
            login(access_token, is_admin, user_id);
            // ログイン成功後、AuthContextのcheckAuthがリダイレクトを処理するため、ここでは何もしない
        } catch (err) {
            setError('ネットワークエラーが発生しました。');
        } finally {
            setLoading(false); // ローディング終了
        }
    };

    return (
        <div className="bg-dark-bg flex items-center justify-center h-screen">
            <div className="bg-dark-card p-8 rounded-lg shadow-lg w-full max-w-md border border-dark-border backdrop-filter backdrop-blur-sm">
                <h2 className="text-2xl font-bold text-light-text text-center mb-6">ログイン</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <Input
                        label="ユーザー名"
                        type="text"
                        name="username"
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        disabled={loading} // ローディング中は入力不可
                    />
                    <Input
                        label="パスワード"
                        type="password"
                        name="password"
                        id="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading} // ローディング中は入力不可
                    />
                    <div className="pt-4"> {/* space-y-4の代わりにpt-4で調整 */}
                        <Button type="submit" variant="primary" className="w-full" disabled={loading}>
                            {loading ? <LoadingSpinner size="small" /> : 'ログイン'}
                        </Button>
                    </div>
                </form>
                <ErrorMessage message={error} />
            </div>
        </div>
    );
};

export default LoginPage;
