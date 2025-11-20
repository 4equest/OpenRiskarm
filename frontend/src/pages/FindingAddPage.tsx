import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FindingForm from '../components/FindingForm';
import { useAuth } from '../utils/auth';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner.tsx';

interface Location {
    method: string;
    url: string;
    parameter: string;
}

interface FindingFormData {
    title: string;
    severity: string;
    feasibility: string;
    severity_reason: string;
    feasibility_reason: string;
    locations: Location[];
    description: string;
    reproduction_steps: string[];
    solutions: string;
    other_remarks: string;
    references: string[];
    not_found: boolean;
}

const FindingAddPage: React.FC = () => {
    const { domainId } = useParams<{ domainId: string }>();
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false); // ローディング状態を追加
    const navigate = useNavigate();

    const { isAdmin, currentUserId, logout } = useAuth();

    const handleSubmit = async (formData: FindingFormData) => {
        setError(null);
        setSuccessMessage(null);
        setLoading(true); // ローディング開始

        try {
            const response = await fetch(`/api/domains/${domainId}/findings/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Findingの追加に失敗しました。');
            }

            setSuccessMessage('Findingが正常に追加されました。');
            navigate(`/domains/${domainId}`); // ドメイン詳細ページにリダイレクト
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">Finding追加</h2>
                    <FindingForm onSubmit={handleSubmit} isEditMode={false} />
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

export default FindingAddPage;
