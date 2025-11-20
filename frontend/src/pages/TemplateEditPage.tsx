import React, { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import TemplateForm from '../components/TemplateForm';
import { useAuth } from '../utils/auth';
import { useApiData } from '../hooks/useApiData';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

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

const TemplateEditPage: React.FC = () => {
    const { templateId } = useParams<{ templateId: string }>();
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const navigate = useNavigate();
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchTemplate = useCallback(async (token: string) => {
        const response = await fetch(`/api/templates/${templateId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('テンプレート情報の取得に失敗しました。');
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
    }, [templateId]);

    const { data: initialData, loading, error: apiError } = useApiData<TemplateFormData>({
        fetchFunction: fetchTemplate,
        dependencies: [templateId],
    });

    const handleSubmit = async (formData: TemplateFormData) => {
        setError(null); // フォーム送信時のエラーをクリア
        setSuccessMessage(null);

        try {
            const response = await fetch(`/api/templates/${templateId}/edit`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'テンプレートの保存に失敗しました。');
            }

            setSuccessMessage('テンプレートが正常に保存されました。');
            navigate(`/templates/${templateId}`); // テンプレート詳細ページにリダイレクト
        } catch (err: any) {
            setError(err.message); // フォーム送信時のエラーを設定
        }
    };


    return (
        <>
            {loading ? (
                <LoadingSpinner />
            ) : (
                <main className="flex-1 p-8">
                    <h2 className="text-3xl font-bold text-light-text mb-6">テンプレート編集: {initialData?.title}</h2>
                    <ErrorMessage message={error || apiError} />
                    {initialData && <TemplateForm initialData={initialData} onSubmit={handleSubmit} isEditMode={true} />}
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

export default TemplateEditPage;
