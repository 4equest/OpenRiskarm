import React, { useState } from 'react';
import TemplateForm from '../components/TemplateForm';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/auth.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import LoadingSpinner from '../components/LoadingSpinner.tsx';

interface Location {
    method: string;
    url: string;
    parameter: string;
}

interface TemplateFormData {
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

const TemplateAddPage: React.FC = () => {
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false); // ローディング状態を追加
    const navigate = useNavigate();

    const { isAdmin, currentUserId, logout } = useAuth();

    const handleSubmit = async (formData: TemplateFormData) => {
        setError(null);
        setSuccessMessage(null);
        setLoading(true); // ローディング開始

        try {
            const response = await fetch('/api/templates/add/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'テンプレートの追加に失敗しました。');
            }

            setSuccessMessage('テンプレートが正常に追加されました。');
            navigate('/templates'); // テンプレートリストページにリダイレクト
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">Findingテンプレート追加</h2>
                    <TemplateForm onSubmit={handleSubmit} isEditMode={false} />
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

export default TemplateAddPage;
