import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { confirmDelete } from '../utils/helpers';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import CollapsibleText from '../components/CollapsibleText.tsx';
import type { User } from '../types/User';
import type { Domain } from '../types/Domain';
import type { Finding } from '../types/Finding';
import { API_BASE_URL } from '../utils/constants';
import Button from '../components/Button';


const FindingDetailPage: React.FC = () => {
    const { findingId } = useParams<{ findingId: string }>();
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchFindingAndUsers = useCallback(async (token: string) => {
        const findingResponse = await fetch(`${API_BASE_URL}/findings/${findingId}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!findingResponse.ok) {
            throw new Error('Finding情報の取得に失敗しました。');
        }
        const findingData: Finding = await findingResponse.json();

        const usersResponse = await fetch(`${API_BASE_URL}/users/`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!usersResponse.ok) {
            throw new Error('ユーザーリストの取得に失敗しました。');
        }
        const usersData: User[] = await usersResponse.json();

        return { findingData, usersData };
    }, [findingId]);

    const { data, loading, error: apiError, refetch } = useApiData<{ findingData: Finding, usersData: User[] }>({
        fetchFunction: fetchFindingAndUsers,
        dependencies: [findingId],
    });

    const finding = data?.findingData;
    const users = data?.usersData || [];

    const handleUpdateProgress = async (action: 'prev' | 'next') => {
        try {
            const response = await fetch(`${API_BASE_URL}/findings/${findingId}/progress`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ action }),
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || '進捗状況の更新に失敗しました。');
            }
            const updatedFinding: Finding = await response.json();
            if (finding) {
                // findingステートを直接更新するのではなく、refetchを呼び出す
                refetch();
            }
        } catch (err: any) {
            setError(err.message);
        }
    };

    const handleAssignUser = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const userId = e.target.value;
        try {
            const response = await fetch(`${API_BASE_URL}/findings/${findingId}/assign`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ user_id: userId }),
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || '担当者の変更に失敗しました。');
            }
            const updatedFinding: Finding = await response.json();
            if (finding) {
                refetch();
            }
        } catch (err: any) {
            setError(err.message);
        }
    };

    const handleAssignReviewer = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const userId = e.target.value;
        try {
            const response = await fetch(`${API_BASE_URL}/findings/${findingId}/assign_reviewer`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ user_id: userId || null }), // 未割当の場合はnullを送信
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'レビュアーの変更に失敗しました。');
            }
            const updatedFinding: Finding = await response.json();
            if (finding) {
                refetch();
            }
        } catch (err: any) {
            setError(err.message);
        }
    };

    const handleDeleteFinding = async () => {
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
                    // 削除成功後、ドメイン詳細ページにリダイレクト
                    if (finding?.domain?.id) {
                        window.location.href = `/domains/${finding.domain.id}`;
                    } else {
                        window.location.href = '/findings'; // またはFindingリストページ
                    }
                } else {
                    const errorData = await response.json();
                    alert(`Findingの削除に失敗しました: ${errorData.msg}`);
                }
            } catch (err: any) {
                setError(err.message);
            }
        }
    };


    if (loading) {
        return <LoadingSpinner />;
    }

    if (!finding) {
        return <div className="flex items-center justify-center h-screen">Findingが見つかりません。</div>;
    }

    const canEditOrAssign = isAdmin || (finding.assigned_user?.id && Number(finding.assigned_user.id) === currentUserId) || (finding.reviewer_user && finding.reviewer_user.id && Number(finding.reviewer_user.id) === currentUserId);

    return (
        <>
            <main className="flex-1 p-8">
                <Link to={`/domains/${finding.domain?.id}`}>ドメイン詳細に戻る</Link>
                <ErrorMessage message={error || apiError} />
                <div className="flex items-center mt-4">
                    <h2 className="text-xl font-bold text-light-text mb-3">進行状況: {finding.status}</h2>
                    {canEditOrAssign && (
                        <div className="flex items-center space-x-4 mb-1 ml-4">
                            <button type="button" onClick={() => handleUpdateProgress('prev')} className="text-medium-text hover:text-light-text">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                                </svg>
                            </button>
                            <button type="button" onClick={() => handleUpdateProgress('next')} className="text-medium-text hover:text-light-text">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
                <div className="flex items-center">
                    <h2 className="text-xl font-bold text-light-text mb-3">担当者: {finding.assigned_user?.username || "未割り当て"}</h2>
                    {isAdmin && (
                        <div className="inline mb-2 ml-2">
                            <select name="user_id" className="border rounded px-2 py-1 bg-dark-card text-light-text border-dark-border focus:outline-none focus:ring-2 focus:ring-accent-gray" onChange={handleAssignUser} value={finding.assigned_user?.id || ''}>
                                {users.map(user => (
                                    <option key={user.id} value={user.id}>{user.username}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
                <div className="flex items-center">
                    <h2 className="text-xl font-bold text-light-text mb-3">レビュアー: {finding.reviewer_user?.username || "未割り当て"}</h2>
                    {(isAdmin || (finding.assigned_user?.id && Number(finding.assigned_user.id) === currentUserId)) && (
                        <div className="inline mb-2 ml-2">
                            <select name="user_id" className="border rounded px-2 py-1 bg-dark-card text-light-text border-dark-border focus:outline-none focus:ring-2 focus:ring-accent-gray" onChange={handleAssignReviewer} value={finding.reviewer_user?.id || ''}>
                                <option value="">未割当</option>
                                {users.map(user => (
                                    <option key={user.id} value={user.id}>{user.username}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                <h2 className="text-3xl font-bold text-light-text mb-6">{finding.not_found && '[未検出]'}{finding.title}</h2>

                <div className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm mt-4">
                    {finding.not_found && (
                        <p className="font-semibold text-lg mb-2 text-medium-text"><strong>未検出の脆弱性</strong></p>
                    )}
                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>危険度:</strong> {finding.risk_level}</p>
                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>被害度:</strong> {finding.severity}</p>
                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>実現度:</strong> {finding.feasibility}</p>
                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>被害設定理由:</strong></p>
                    <CollapsibleText text={finding.severity_reason} maxLength={2000} className="text-medium-text" />
                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>実現度設定理由:</strong></p>
                    <CollapsibleText text={finding.feasibility_reason} maxLength={2000} className="text-medium-text" />

                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>発生個所:</strong></p>
                    <ul className="list-disc pl-6 mb-4 text-medium-text">
                        {finding.locations.map((location, index) => (
                            <li key={index}>{location.method} {location.url} - {location.parameter}</li>
                        ))}
                    </ul>

                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>説明:</strong></p>
                    <CollapsibleText text={finding.description} maxLength={3000} className="text-medium-text" />

                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>再現方法:</strong></p>
                    <ul className="list-decimal pl-6 mb-4 text-medium-text">
                        {finding.reproduction_steps.map((step, index) => (
                            <li key={index}><CollapsibleText text={step} maxLength={1500} /></li>
                        ))}
                    </ul>

                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>対策方法:</strong></p>
                    <CollapsibleText text={finding.solutions} maxLength={3000} className="text-medium-text" />

                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>その他指摘事項:</strong></p>
                    <CollapsibleText text={finding.other_remarks} maxLength={2000} className="text-medium-text" />

                    <p className="font-semibold text-lg mb-2 text-light-text"><strong>参考文献:</strong></p>
                    <ul className="list-decimal pl-6 mb-4 text-medium-text">
                        {finding.references.map((reference, index) => (
                            <li key={index}><CollapsibleText text={reference} maxLength={1500} /></li>
                        ))}
                    </ul>

                    <div className="mt-4 flex flex-wrap gap-2">
                        {(finding.assigned_user?.id && Number(finding.assigned_user.id) === currentUserId || isAdmin) && (
                            <Link to={`/findings/${finding.id}/edit`}>
                                <Button variant="primary">編集</Button>
                            </Link>
                        )}
                        <Link to={`/reports/finding/${finding.id}`}>
                            <Button variant="secondary">プレビュー</Button>
                        </Link>
                        {isAdmin && (
                            <Button onClick={handleDeleteFinding} variant="danger">削除</Button>
                        )}
                    </div>
                </div>
            </main>
        </>
    );
};

export default FindingDetailPage;
