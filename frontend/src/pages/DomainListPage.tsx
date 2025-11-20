import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import { confirmDelete } from '../utils/helpers';
import { API_BASE_URL } from '../utils/constants';
import type { Domain } from '../types/Domain';
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '../components/Table';
import Button from '../components/Button';


const DomainListPage: React.FC = () => {
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchDomainsData = useCallback(async (token: string) => {
        const response = await fetch(`${API_BASE_URL}/domains`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('ドメインリストの取得に失敗しました。');
        }
        return await response.json();
    }, []);

    const { data: domains, loading, error: apiError, refetch } = useApiData<Domain[]>({
        fetchFunction: fetchDomainsData,
        initialData: [],
    });

    const handleDeleteDomain = async (domainId: number) => {
        if (confirmDelete('このドメインを削除してもよろしいですか？関連するFindingは削除されませんが、非表示になります。削除を続行するには「はい」と入力してください')) {
            try {
                const response = await fetch(`${API_BASE_URL}/domains/${domainId}/delete`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (response.ok) {
                    alert('ドメインが削除されました。');
                    refetch(); // データを再取得して更新
                } else {
                    const errorData = await response.json();
                    alert(`ドメインの削除に失敗しました: ${errorData.msg}`);
                }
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">ドメイン一覧</h2>
                    <div className="mb-4">
                        <Link to="/domains/add">
                            <Button variant="primary" className="mr-2">ドメインを追加</Button>
                        </Link>
                        <Link to="/domains/bulk-add">
                            <Button variant="primary">ドメインを一括追加</Button>
                        </Link>
                    </div>
                    <ErrorMessage message={error || apiError} />
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>ドメイン名</TableHeaderCell>
                                <TableHeaderCell>説明</TableHeaderCell>
                                <TableHeaderCell>URL</TableHeaderCell>
                                <TableHeaderCell className="text-center">Finding数</TableHeaderCell>
                                <TableHeaderCell className="text-center">操作</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {domains && domains.length > 0 ? (
                                domains.map((domain) => (
                                    <TableRow key={domain.id}>
                                        <TableCell>
                                            <Link to={`/domains/${domain.id}`}>
                                                {domain.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell>{domain.description}</TableCell>
                                        <TableCell>
                                            <a href={domain.url} target="_blank" rel="noopener noreferrer">
                                                {domain.url}
                                            </a>
                                        </TableCell>
                                        <TableCell className="text-center">{domain.findings_count}</TableCell>
                                        <TableCell className="text-center">
                                            <Link to={`/domains/${domain.id}/edit`} className="mr-2">編集</Link>
                                            {isAdmin && (
                                                <Button
                                                    variant="danger"
                                                    outline
                                                    size="small"
                                                    onClick={() => handleDeleteDomain(domain.id)}
                                                    className="ml-2"
                                                >
                                                    削除
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-medium-text">ドメインが見つかりませんでした。</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </main>
            )}
        </>
    );
};

export default DomainListPage;
