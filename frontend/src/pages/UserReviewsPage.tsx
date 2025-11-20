import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { confirmDelete } from '../utils/helpers';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '../components/Table';
import Button from '../components/Button';

interface User {
    id: string;
    username: string;
    is_admin: boolean;
}

interface Domain {
    id: string;
    name: string;
}

interface Finding {
    id: string;
    title: string;
    risk_level: string;
    severity: string;
    feasibility: string;
    status: string;
    not_found: boolean;
    deleted: boolean;
    domain: Domain;
    reviewer_user: User | null;
    assigned_user: User;
}

const UserReviewsPage: React.FC = () => {
    const { userId } = useParams<{ userId: string }>();
    const [user, setUser] = useState<User | null>(null);
    const [findings, setFindings] = useState<Finding[]>([]);
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchUserAndReviews = useCallback(async (token:string) => {
        const userResponse = await fetch(`/api/users/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!userResponse.ok) {
            throw new Error('ユーザー情報の取得に失敗しました。');
        }
        const userData: User = await userResponse.json();

        const reviewsResponse = await fetch(`/api/users/${userId}/reviews`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!reviewsResponse.ok) {
            throw new Error('レビュー待ちFinding情報の取得に失敗しました。');
        }
        const reviewsData: Finding[] = await reviewsResponse.json();

        return { userData, reviewsData };
    }, [userId]);

    const { data, loading, error: apiError } = useApiData<{ userData: User, reviewsData: Finding[] }>({
        fetchFunction: fetchUserAndReviews,
        dependencies: [userId],
    });

    useEffect(() => {
        if (data) {
            setUser(data.userData);
            setFindings(data.reviewsData);
        }
    }, [data]);

    const handleDelete = async (findingId: string) => {
        if (confirmDelete()) {
            try {
                const response = await fetch(`/api/findings/${findingId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (!response.ok) {
                    throw new Error('Findingの削除に失敗しました。');
                }
                setFindings(prevFindings => prevFindings.filter(finding => finding.id !== findingId));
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
                    {!user ? (
                        <div className="flex items-center justify-center h-screen text-medium-text">ユーザーが見つかりません。</div>
                    ) : (
                        <>
                            <h2 className="text-3xl font-bold text-light-text mb-6">{user?.username}のレビュー待ちFinding一覧</h2>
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
                                        <TableHeaderCell className="text-center">進捗状況</TableHeaderCell>
                                        <TableHeaderCell className="text-center">操作</TableHeaderCell>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {findings.length > 0 ? (
                                        findings.map((finding) => (
                                            <TableRow key={finding.id}>
                                                <TableCell>
                                                    <Link to={`/domains/${finding.domain.id}`}>
                                                        {finding.domain.name}
                                                    </Link>
                                                </TableCell>
                                                <TableCell>
                                                    <Link to={`/findings/${finding.id}`}>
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
                                                <TableCell className="text-center">{finding.status}</TableCell>
                                                <TableCell className="text-center">
                                                    {isAdmin && (
                                                        <Button
                                                            variant="danger"
                                                            outline
                                                            size="small"
                                                            onClick={() => handleDelete(finding.id)}
                                                        >
                                                            削除
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center text-medium-text">レビュー待ちFindingが見つかりませんでした。</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </>
                    )}
                </main>
            )}
        </>
    );
};

export default UserReviewsPage;
