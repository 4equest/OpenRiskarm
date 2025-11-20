import React, { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DomainForm from '../components/DomainForm';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';

interface DomainFormData {
    name: string;
    description: string;
    url: string;
    start_date: string;
    end_date: string;
    survey_items: string[];
}

const DomainEditPage: React.FC = () => {
    const { domainId } = useParams<{ domainId: string }>();
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const navigate = useNavigate();
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchDomain = useCallback(async (token: string) => {
        const response = await fetch(`/api/domains/${domainId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('ドメイン情報の取得に失敗しました。');
        }
        const data = await response.json();
        return {
            name: data.name,
            description: data.description,
            url: data.url,
            start_date: data.start_date ? new Date(data.start_date).toISOString().split('T')[0] : '',
            end_date: data.end_date ? new Date(data.end_date).toISOString().split('T')[0] : '',
            survey_items: data.survey_items || [],
        };
    }, [domainId]);

    const { data: initialData, loading, error: apiError } = useApiData<DomainFormData>({
        fetchFunction: fetchDomain,
        dependencies: [domainId],
    });

    const handleSubmit = async (formData: DomainFormData) => {
        setError(null);
        setSuccessMessage(null);

        try {
            const response = await fetch(`/api/domains/${domainId}/edit`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'ドメインの保存に失敗しました。');
            }

            setSuccessMessage('ドメインが正常に保存されました。');
            navigate(`/domains/${domainId}`); // ドメイン詳細ページにリダイレクト
        } catch (err: any) {
            setError(err.message);
        }
    };


    return (
        <>
            {loading ? (
                <LoadingSpinner />
            ) : (
                <main className="flex-1 p-8">
                    <h2 className="text-3xl font-bold text-light-text mb-6">ドメイン編集</h2>
                    <ErrorMessage message={error || apiError} />
                    {initialData && <DomainForm initialData={initialData} onSubmit={handleSubmit} isEditMode={true} />}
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

export default DomainEditPage;
