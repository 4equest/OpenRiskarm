import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/auth.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import Input from '../components/Input';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner.tsx';

const AdminUserCreatePage: React.FC = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isAdminUser, setIsAdminUser] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false); // ローディング状態を追加
    const navigate = useNavigate();

    const { isAdmin, currentUserId, logout } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);
        setLoading(true); // ローディング開始

        try {
            const response = await fetch('/api/admin/users/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ username, password, is_admin: isAdminUser }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'ユーザーの作成に失敗しました。');
            }

            setSuccessMessage('ユーザーが正常に作成されました。');
            setUsername('');
            setPassword('');
            setIsAdminUser(false);
            navigate('/admin/users'); // ユーザーリストページにリダイレクト
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false); // ローディング終了
        }
    };


    return (
        <>
            {loading ? (
                <LoadingSpinner />
            ) : (
                <main className="flex-1 p-8">
                    <h2 className="text-3xl font-bold text-light-text mb-6">新規ユーザー作成</h2>

                    <form onSubmit={handleSubmit} className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm">
                        <Input
                            label="ユーザー名"
                            type="text"
                            id="username"
                            name="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            disabled={loading} // ローディング中は入力不可
                        />

                        <Input
                            label="パスワード"
                            type="password"
                            id="password"
                            name="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            disabled={loading} // ローディング中は入力不可
                        />

                        <div className="mb-4">
                            <label className="inline-flex items-center">
                                <input
                                    type="checkbox"
                                    name="is_admin"
                                    checked={isAdminUser}
                                    onChange={(e) => setIsAdminUser(e.target.checked)}
                                    className="mr-2 h-4 w-4 text-accent-gray border-dark-border rounded focus:ring-accent-gray"
                                    disabled={loading} // ローディング中は入力不可
                                />
                                <span className="ml-2 text-light-text">管理者権限</span>
                            </label>
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" variant="primary" disabled={loading}>
                                {loading ? <LoadingSpinner size="small" /> : '作成'}
                            </Button>
                        </div>
                    </form>
                    <ErrorMessage message={error} />
                    {successMessage && (
                        <div className="mt-4 text-success-DEFAULT text-center">
                            {successMessage}
                        </div>
                    )}
                </main>
            )}
        </>
    );
};

export default AdminUserCreatePage;
