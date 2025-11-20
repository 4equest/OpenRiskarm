import React, { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FindingForm from '../components/FindingForm';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';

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

const FindingEditPage: React.FC = () => {
    const { findingId } = useParams<{ findingId: string }>();
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const navigate = useNavigate();
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchFinding = useCallback(async (token: string) => {
        const response = await fetch(`/api/findings/${findingId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('Finding情報の取得に失敗しました。');
        }
        const data = await response.json();
        return {
            title: data.title,
            severity: data.severity,
            feasibility: data.feasibility,
            severity_reason: data.severity_reason,
            feasibility_reason: data.feasibility_reason,
            locations: data.locations || [],
            description: data.description,
            reproduction_steps: data.reproduction_steps || [],
            solutions: data.solutions,
            other_remarks: data.other_remarks,
            references: data.references || [],
            not_found: data.not_found,
        };
    }, [findingId]);

    const { data: initialData, loading, error: apiError } = useApiData<FindingFormData>({
        fetchFunction: fetchFinding,
        dependencies: [findingId],
    });

    const handleSubmit = async (formData: FindingFormData) => {
        setError(null);
        setSuccessMessage(null);

        try {
            const response = await fetch(`/api/findings/${findingId}/edit`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Findingの保存に失敗しました。');
            }

            setSuccessMessage('Findingが正常に保存されました。');
            navigate(`/findings/${findingId}`); // Finding詳細ページにリダイレクト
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">Finding編集: {initialData?.title}</h2>
                    <ErrorMessage message={error || apiError} />
                    {initialData && <FindingForm initialData={initialData} onSubmit={handleSubmit} isEditMode={true} />}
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

export default FindingEditPage;
