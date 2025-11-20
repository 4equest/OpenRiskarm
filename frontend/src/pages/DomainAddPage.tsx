import React, { useState } from 'react';
import DomainForm from '../components/DomainForm';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/auth.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import LoadingSpinner from '../components/LoadingSpinner.tsx';

interface DomainFormData {
    name: string;
    description: string;
    url: string;
    start_date: string;
    end_date: string;
    survey_items: string[];
}

const DomainAddPage: React.FC = () => {
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false); // ローディング状態を追加
    const navigate = useNavigate();

    const { isAdmin, currentUserId, logout } = useAuth();

    const handleSubmit = async (formData: DomainFormData) => {
        setError(null);
        setSuccessMessage(null);
        setLoading(true); // ローディング開始

        try {
            const response = await fetch('/api/domains/add/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'ドメインの追加に失敗しました。');
            }

            setSuccessMessage('ドメインが正常に追加されました。');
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">ドメインの追加</h2>
                    <DomainForm onSubmit={handleSubmit} isEditMode={false} />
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

export default DomainAddPage;
