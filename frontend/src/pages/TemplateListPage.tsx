import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { confirmDelete } from '../utils/helpers';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '../components/Table';
import Button from '../components/Button';

interface Template {
    id: string;
    title: string;
    risk_level: string;
    severity: string;
    feasibility: string;
    not_found: boolean;
}

const TemplateListPage: React.FC = () => {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchTemplatesData = useCallback(async (token: string) => {
        const response = await fetch('/api/templates', {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('テンプレートリストの取得に失敗しました。');
        }
        return await response.json();
    }, []);

    const { data: fetchedTemplates, loading, error: apiError } = useApiData<Template[]>({
        fetchFunction: fetchTemplatesData,
    });

    useEffect(() => {
        if (fetchedTemplates) {
            setTemplates(fetchedTemplates);
        }
    }, [fetchedTemplates]);

    const handleDelete = async (templateId: string) => {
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
                setTemplates(prevTemplates => prevTemplates.filter(template => template.id !== templateId));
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
                <main className="p-8">
                    <h2 className="text-3xl font-bold text-light-text mb-6">Findingテンプレート一覧</h2>
                    <div className="mb-4">
                        <Link to="/templates/add">
                            <Button variant="primary">テンプレートの作成</Button>
                        </Link>
                    </div>
                    <ErrorMessage message={error || apiError} />
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>タイトル</TableHeaderCell>
                                <TableHeaderCell className="text-center">危険度</TableHeaderCell>
                                <TableHeaderCell className="text-center">被害度</TableHeaderCell>
                                <TableHeaderCell className="text-center">実現度</TableHeaderCell>
                                <TableHeaderCell className="text-center">操作</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {templates.length > 0 ? (
                                templates.map((template) => (
                                    <TableRow key={template.id}>
                                        <TableCell>
                                            <Link to={`/templates/${template.id}`} className="text-link-DEFAULT hover:text-link-hover hover:underline">
                                                {template.not_found && '[未検出用]'}
                                                {template.title}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-center">{template.risk_level}</TableCell>
                                        <TableCell className="text-center">{template.severity}</TableCell>
                                        <TableCell className="text-center">{template.feasibility}</TableCell>
                                        <TableCell className="text-center">
                                            {isAdmin && (
                                                <Button
                                                    variant="danger"
                                                    outline
                                                    size="small"
                                                    onClick={() => handleDelete(template.id)}
                                                    className="ml-4"
                                                >
                                                    削除
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-medium-text">テンプレートが見つかりませんでした。</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </main>
            )}
        </>
    );
};

export default TemplateListPage;
