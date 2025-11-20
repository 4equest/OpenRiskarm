import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { confirmDelete } from '../utils/helpers';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import Button from '../components/Button';

interface Location {
    method: string;
    url: string;
    parameter: string;
}

interface Template {
    id: string;
    title: string;
    risk_level: string;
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

const TemplateDetailPage: React.FC = () => {
    const { templateId } = useParams<{ templateId: string }>();
    const [template, setTemplate] = useState<Template | null>(null);
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchTemplateData = useCallback(async (token: string) => {
        const response = await fetch(`/api/templates/${templateId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('テンプレート情報の取得に失敗しました。');
        }
        return await response.json();
    }, [templateId]);

    const { data: fetchedTemplate, loading, error: apiError } = useApiData<Template>({
        fetchFunction: fetchTemplateData,
        dependencies: [templateId],
    });

    useEffect(() => {
        if (fetchedTemplate) {
            setTemplate(fetchedTemplate);
        }
    }, [fetchedTemplate]);

    const handleDeleteTemplate = async () => {
        if (confirmDelete()) {
            try {
                const response = await fetch(`/api/templates/${templateId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (!response.ok) {
                    throw new Error('テンプレートの削除に失敗しました。');
                }
                window.location.href = '/templates'; // テンプレートリストページにリダイレクト
            } catch (err: any) {
                setError(err.message);
            }
        }
    };

    return (
        <>
            {loading ? (
                <LoadingSpinner />
            ) : (
                <main className="flex-1 p-8">
                    {!template ? (
                        <div className="flex items-center justify-center h-screen text-medium-text">テンプレートが見つかりません。</div>
                    ) : (
                        <>
                            <Link to="/templates">
                                <Button variant="secondary" outline size="small" className="mb-4">テンプレート一覧に戻る</Button>
                            </Link>
                            <ErrorMessage message={error || apiError} />
                            <h2 className="text-3xl font-bold text-light-text mb-6">{template?.not_found && '[未検出用]'}{template?.title}</h2>

                            <div className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm mt-4">
                                {template?.not_found && (
                                    <p className="font-semibold text-lg mb-2 text-medium-text"><strong>未検出の脆弱性用テンプレート</strong></p>
                                )}
                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>危険度:</strong> {template?.risk_level}</p>
                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>被害度:</strong> {template?.severity}</p>
                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>実現度:</strong> {template?.feasibility}</p>
                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>被害設定理由:</strong></p>
                                <p className="mb-4 text-medium-text">{template?.severity_reason}</p>
                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>実現度設定理由:</strong></p>
                                <p className="mb-4 text-medium-text">{template?.feasibility_reason}</p>

                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>発生個所:</strong></p>
                                <ul className="list-disc list-inside pl-6 mb-4 text-medium-text">
                                    {template?.locations.map((location, index) => (
                                        <li key={index}>{location.method} {location.url} - {location.parameter}</li>
                                    ))}
                                </ul>

                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>説明:</strong></p>
                                <p className="mb-4 text-medium-text">{template?.description}</p>

                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>再現方法:</strong></p>
                                <ul className="list-decimal list-inside pl-6 mb-4 text-medium-text">
                                    {template?.reproduction_steps.map((step, index) => (
                                        <li key={index}>{step}</li>
                                    ))}
                                </ul>

                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>対策方法:</strong></p>
                                <p className="mb-4 text-medium-text">{template?.solutions}</p>

                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>その他指摘事項:</strong></p>
                                <p className="mb-4 text-medium-text">{template?.other_remarks}</p>

                                <p className="font-semibold text-lg mb-2 text-light-text"><strong>参考文献:</strong></p>
                                <ul className="list-decimal list-inside pl-6 mb-4 text-medium-text">
                                    {template?.references.map((reference, index) => (
                                        <li key={index}>{reference}</li>
                                    ))}
                                </ul>

                                <div className="mt-4 flex flex-wrap gap-2">
                                    <Link to={`/templates/${template?.id}/edit`}>
                                        <Button variant="primary">編集</Button>
                                    </Link>
                                    <Link to={`/templates/${template?.id}/preview`}>
                                        <Button variant="secondary">プレビュー</Button>
                                    </Link>
                                    {isAdmin && (
                                        <Button onClick={handleDeleteTemplate} variant="danger">削除</Button>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </main>
            )}
        </>
    );
};

export default TemplateDetailPage;
