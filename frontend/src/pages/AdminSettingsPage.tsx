import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import Input from '../components/Input';
import Button from '../components/Button';

interface Setting {
    report_title: string;
    not_found_prefix: string;
    discord_webhook_url: string;
}

const AdminSettingsPage: React.FC = () => {
    const [settings, setSettings] = useState<Setting>({
        report_title: '',
        not_found_prefix: '',
        discord_webhook_url: '',
    });
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    useAuth();

    const fetchSettingsData = useCallback(async (token: string) => {
        const response = await fetch('/api/admin/settings', {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('設定情報の取得に失敗しました。');
        }
        return await response.json();
    }, []);

    const { data: fetchedSettings, loading, error: apiError } = useApiData<Setting>({
        fetchFunction: fetchSettingsData,
    });

    useEffect(() => {
        if (fetchedSettings) {
            setSettings(fetchedSettings);
        }
    }, [fetchedSettings]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setSettings(prevSettings => ({
            ...prevSettings,
            [name]: value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        try {
            const response = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify(settings),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || '設定の保存に失敗しました。');
            }

            setSuccessMessage('設定が正常に保存されました。');
        } catch (err: unknown) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('An unknown error occurred');
            }
        }
    };


    return (
        <>
            {loading ? (
                <LoadingSpinner />
            ) : (
                <main className="flex-1 p-8">
                    <h2 className="text-3xl font-bold text-light-text mb-6">システム設定</h2>
                    <ErrorMessage message={error || apiError} />
                    <form onSubmit={handleSubmit} className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm">
                        <Input
                            label="共有されるレポートタイトル"
                            type="text"
                            name="report_title"
                            id="report_title"
                            value={settings.report_title}
                            onChange={handleChange}
                            required
                        />
                        <p className="text-sm text-medium-text mt-1 mb-4">Jinjaテンプレートを使用できます。例: 脆弱性診断結果_{'{'}{'{'}domain.name{'}'}{'}'}</p>
                        <p className="text-sm text-medium-text mt-1 mb-4">domainではid name description url start_date end_dateが指定できます。</p>
                        <Input
                            label="未検出の脆弱性のタイトルにつける文字"
                            type="text"
                            name="not_found_prefix"
                            id="not_found_prefix"
                            value={settings.not_found_prefix}
                            onChange={handleChange}
                            required
                        />
                        <Input
                            label="Discordの更新通知用WebhookURL"
                            type="url"
                            name="discord_webhook_url"
                            id="discord_webhook_url"
                            value={settings.discord_webhook_url}
                            onChange={handleChange}
                            pattern="https://discord.com/api/webhooks/.*"
                        />
                        <p className="text-sm text-medium-text mt-1 mb-4">空白の場合は更新通知は送られません。</p>
                        <Button type="submit" variant="primary">設定を保存</Button>
                    </form>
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

export default AdminSettingsPage;
