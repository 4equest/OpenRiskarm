import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { confirmDelete } from '../utils/helpers';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import { API_BASE_URL } from '../utils/constants';
import type { User } from '../types/User';
import type { Domain } from '../types/Domain';
import type { Finding } from '../types/Finding';
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '../components/Table';
import Button from '../components/Button';


const FindingListPage: React.FC = () => {
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchFindingsData = useCallback(async (token: string) => {
        const response = await fetch(`${API_BASE_URL}/findings`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('Findingリストの取得に失敗しました。');
        }
        return await response.json();
    }, []);

    const { data: findings, loading, error: apiError, refetch } = useApiData<Finding[]>({
        fetchFunction: fetchFindingsData,
        initialData: [],
    });

    const handleDelete = async (findingId: number) => {
        if (confirmDelete('このFindingを削除してもよろしいですか？削除を続行するには「はい」と入力してください')) {
            try {
                const response = await fetch(`${API_BASE_URL}/findings/${findingId}/delete`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (response.ok) {
                    alert('Findingが削除されました。');
                    refetch(); // データを再取得して更新
                } else {
                    const errorData = await response.json();
                    alert(`Findingの削除に失敗しました: ${errorData.msg}`);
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">Finding一覧</h2>
                    <ErrorMessage message={error || apiError} />
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>ドメイン</TableHeaderCell>
                                <TableHeaderCell>タイトル</TableHeaderCell>
                                <TableHeaderCell className="text-center">危険度</TableHeaderCell>
                                <TableHeaderCell className="text-center">被害度</TableHeaderCell>
                                <TableHeaderCell className="text-center">実現度</TableHeaderCell>
                                <TableHeaderCell className="text-center">担当者</TableHeaderCell>
                                <TableHeaderCell className="text-center">レビュア</TableHeaderCell>
                                <TableHeaderCell className="text-center">進捗状況</TableHeaderCell>
                                <TableHeaderCell className="text-center">操作</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {findings && findings.length > 0 ? (
                                findings.map((finding) => (
                                    <TableRow key={finding.id}>
                                        <TableCell>
                                            <Link to={`/domains/${finding.domain?.id}`} className="text-link-DEFAULT hover:text-link-hover hover:underline">
                                                {finding.domain?.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            <Link to={`/findings/${finding.id}`} className="text-link-DEFAULT hover:text-link-hover hover:underline">
                                                {finding.not_found && '[未検出]'}
                                                {finding.title}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-center">{finding.risk_level}</TableCell>
                                        <TableCell className="text-center">{finding.severity}</TableCell>
                                        <TableCell className="text-center">{finding.feasibility}</TableCell>
                                        <TableCell className="text-center">
                                            {finding.assigned_user ? finding.assigned_user.username : '未設定'}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            {finding.reviewer_user ? finding.reviewer_user.username : '未設定'}
                                        </TableCell>
                                        <TableCell className="text-center">{finding.status}</TableCell>
                                        <TableCell className="text-center">
                                            {isAdmin && (
                                                <Button
                                                    variant="danger"
                                                    outline
                                                    size="small"
                                                    onClick={() => handleDelete(finding.id)}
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
                                    <TableCell colSpan={9} className="text-center text-medium-text">Findingが見つかりませんでした。</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </main>
            )}
        </>
    );
};

export default FindingListPage;
