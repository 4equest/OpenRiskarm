import React, { useState, useEffect } from 'react';
import { useAuth } from '../utils/auth.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import Select from '../components/Select'; // Selectコンポーネントをインポート

const UserSettingsPage: React.FC = () => {
    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'rich'); // 'rich' or 'light'
    const [mode, setMode] = useState(localStorage.getItem('mode') || 'dark'); // 'dark' or 'light'
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const { isAdmin, currentUserId, logout } = useAuth(); // isAdmin, currentUserId, logout は使用しないが、useAuthの依存関係で必要

    useEffect(() => {
        // document.documentElementにテーマとモードのデータ属性を適用
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.setAttribute('data-mode', mode);

        // Tailwind CSSのカスタムプロパティを更新
        const root = document.documentElement;
        if (mode === 'dark') {
            root.style.setProperty('--color-primary', '33, 33, 33');
            root.style.setProperty('--color-secondary', '66, 66, 66');
            root.style.setProperty('--color-success', '16, 185, 129');
            root.style.setProperty('--color-warning', '245, 158, 11');
            root.style.setProperty('--color-danger', '239, 68, 68');
            root.style.setProperty('--color-info', '59, 130, 246');
            root.style.setProperty('--color-dark-bg', '26, 26, 26');
            root.style.setProperty('--color-dark-card', '42, 42, 42');
            root.style.setProperty('--color-dark-border', '68, 68, 68');
            root.style.setProperty('--color-light-text', '224, 224, 224');
            root.style.setProperty('--color-medium-text', '176, 176, 176');
            root.style.setProperty('--color-dark-text', '128, 128, 128');
            root.style.setProperty('--color-accent-gray', '102, 102, 102');
            root.style.setProperty('--color-link-blue', '100, 149, 237');
        } else { // light mode
            root.style.setProperty('--color-primary', '243, 244, 246'); // Light Gray
            root.style.setProperty('--color-secondary', '209, 213, 219'); // Lighter Gray
            root.style.setProperty('--color-success', '16, 185, 129');
            root.style.setProperty('--color-warning', '245, 158, 11');
            root.style.setProperty('--color-danger', '239, 68, 68');
            root.style.setProperty('--color-info', '59, 130, 246');
            root.style.setProperty('--color-dark-bg', '255, 255, 255'); // White
            root.style.setProperty('--color-dark-card', '243, 244, 246'); // Light Gray
            root.style.setProperty('--color-dark-border', '229, 231, 235'); // Lighter Gray
            root.style.setProperty('--color-light-text', '17, 24, 39'); // Dark text
            root.style.setProperty('--color-medium-text', '75, 85, 99'); // Medium dark text
            root.style.setProperty('--color-dark-text', '107, 114, 128'); // Darker text
            root.style.setProperty('--color-accent-gray', '102, 102, 102');
            root.style.setProperty('--color-link-blue', '0, 128, 255'); // Bright Blue
        }

        // グリッドパターンの色をモードに合わせて調整
        const gridPattern = document.querySelector('.grid-pattern') as HTMLElement;
        if (gridPattern) {
            if (mode === 'dark') {
                gridPattern.style.backgroundColor = '#1a1a1a';
                gridPattern.style.backgroundImage = `
                    linear-gradient(to right, rgba(68, 68, 68, 0.15) 1px, transparent 2px),
                    linear-gradient(to bottom, rgba(68, 68, 68, 0.15) 1px, transparent 2px)
                `;
            } else { // light mode
                gridPattern.style.backgroundColor = '#f3f4f6';
                gridPattern.style.backgroundImage = `
                    linear-gradient(to right, rgba(156, 163, 175, 0.15) 1px, transparent 2px),
                    linear-gradient(to bottom, rgba(156, 163, 175, 0.15) 1px, transparent 2px)
                `;
            }
        }

        // localStorageに設定を保存
        localStorage.setItem('theme', theme);
        localStorage.setItem('mode', mode);
    }, [theme, mode]);

    const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setTheme(e.target.value);
        setSuccessMessage('テーマが変更されました。');
        setError(null);
    };

    const handleModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setMode(e.target.value);
        setSuccessMessage('モードが変更されました。');
        setError(null);
    };

    return (
        <main className="flex-1 p-8">
            <h2 className="text-3xl font-bold text-light-text mb-6">ユーザー設定</h2>
            <div className={`${document.documentElement.classList.contains('theme-light') ? 'bg-white border-gray-200 shadow-sm' : 'bg-dark-card border-dark-border shadow-md backdrop-filter backdrop-blur-sm'} p-6 rounded-lg`}>
                <div className="mb-4">
                    <label htmlFor="theme-select" className="block text-sm font-medium text-light-text mb-2">デザインテーマ</label>
                    <Select
                        id="theme-select"
                        options={[
                            { value: 'rich', label: 'リッチデザイン (インダストリアル)' },
                            { value: 'light', label: '軽量デザイン (シンプル)' },
                        ]}
                        value={theme}
                        onChange={handleThemeChange}
                    />
                </div>
                <div className="mb-4">
                    <label htmlFor="mode-select" className="block text-sm font-medium text-light-text mb-2">表示モード</label>
                    <Select
                        id="mode-select"
                        options={[
                            { value: 'dark', label: 'ダークモード' },
                            { value: 'light', label: 'ライトモード' },
                        ]}
                        value={mode}
                        onChange={handleModeChange}
                    />
                </div>
                {successMessage && (
                    <div className="mt-4 text-success-DEFAULT text-center">
                        {successMessage}
                    </div>
                )}
                <ErrorMessage message={error} />
            </div>
        </main>
    );
};

export default UserSettingsPage;
