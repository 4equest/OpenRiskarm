import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/auth.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import TextArea from '../components/TextArea';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner.tsx';

const DomainBulkAddPage: React.FC = () => {
    const [csvData, setCsvData] = useState('');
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
            const response = await fetch('/api/domains/bulk-add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ csv_data: csvData }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'ドメインの一括追加に失敗しました。');
            }

            setSuccessMessage('ドメインが正常に一括追加されました。');
            setCsvData('');
            navigate('/domains'); // ドメインリストページにリダイレクト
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">ドメイン一括追加</h2>
                    <form onSubmit={handleSubmit} className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm">
                        <TextArea
                            label="CSVデータ (ドメイン名, 説明, URL)"
                            name="csv_data"
                            id="csv_data"
                            rows={10}
                            placeholder="ドメイン名,説明,URL"
                            value={csvData}
                            onChange={(e) => setCsvData(e.target.value)}
                            disabled={loading} // ローディング中は入力不可
                        />
                        <Button type="submit" variant="primary" disabled={loading}>一括追加</Button>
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

export default DomainBulkAddPage;
