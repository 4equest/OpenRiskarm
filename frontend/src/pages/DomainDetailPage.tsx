import React, { useState, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { confirmDelete } from '../utils/helpers';
import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import type { Domain } from '../types/Domain';
import type { Finding } from '../types/Finding';
import { API_BASE_URL } from '../utils/constants';
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '../components/Table';
import Button from '../components/Button';

type SortKey = 'risk_level' | 'severity' | 'feasibility' | 'assigned_user' | 'reviewer_user' | 'status';
type SortDirection = 'asc' | 'desc';

const riskLevelOrder = { '緊急': 1, '高': 2, '中': 3, '低': 4, 'その他': 5 };
const severityOrder = { '重大': 1, '高': 2, '中': 3, '低': 4, 'その他': 5 };
const feasibilityOrder = { '高': 1, '中': 2, '低': 3, '不可': 4 };
const statusOrder = { 'REVIEWED': 1, 'COMPLETED': 2, 'WIP': 3, 'NOT_STARTED': 4 };


const DomainDetailPage: React.FC = () => {
    const { domainId } = useParams<{ domainId: string }>();
    const [error, setError] = useState<string | null>(null);
    const { isAdmin } = useAuth();
    const [sortKey, setSortKey] = useState<SortKey | null>(null);
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');


    const fetchDomainAndFindings = useCallback(async (token: string) => {
        const domainResponse = await fetch(`${API_BASE_URL}/domains/${domainId}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!domainResponse.ok) {
            throw new Error('ドメイン情報の取得に失敗しました。');
        }
        const domainData: Domain = await domainResponse.json();

        const findingsResponse = await fetch(`${API_BASE_URL}/domains/${domainId}/findings`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!findingsResponse.ok) {
            throw new Error('関連Finding情報の取得に失敗しました。');
        }
        const findingsData: Finding[] = await findingsResponse.json();

        return { domainData, findingsData };
    }, [domainId]);

    const { data, loading, error: apiError, refetch } = useApiData<{ domainData: Domain, findingsData: Finding[] }>({
        fetchFunction: fetchDomainAndFindings,
        dependencies: [domainId],
    });

    const domain = data?.domainData;
    const findings = data?.findingsData || [];

    const sortedFindings = useMemo(() => {
        if (!sortKey) return findings;

        const sorted = [...findings].sort((a, b) => {
            let compareResult = 0;

            switch (sortKey) {
                case 'risk_level':
                    compareResult = (riskLevelOrder[a.risk_level as keyof typeof riskLevelOrder] || 99) - (riskLevelOrder[b.risk_level as keyof typeof riskLevelOrder] || 99);
                    break;
                case 'severity':
                    compareResult = (severityOrder[a.severity as keyof typeof severityOrder] || 99) - (severityOrder[b.severity as keyof typeof severityOrder] || 99);
                    break;
                case 'feasibility':
                    compareResult = (feasibilityOrder[a.feasibility as keyof typeof feasibilityOrder] || 99) - (feasibilityOrder[b.feasibility as keyof typeof feasibilityOrder] || 99);
                    break;
                case 'status':
                    compareResult = (statusOrder[a.status as keyof typeof statusOrder] || 99) - (statusOrder[b.status as keyof typeof statusOrder] || 99);
                    break;
                case 'assigned_user':
                    compareResult = (a.assigned_user?.username || '').localeCompare(b.assigned_user?.username || '');
                    break;
                case 'reviewer_user':
                    compareResult = (a.reviewer_user?.username || '').localeCompare(b.reviewer_user?.username || '');
                    break;
            }

            return sortDirection === 'asc' ? compareResult : -compareResult;
        });

        return sorted;
    }, [findings, sortKey, sortDirection]);

    const handleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDirection('asc');
        }
    };

    const getSortIndicator = (key: SortKey) => {
        if (sortKey !== key) return null;
        return sortDirection === 'asc' ? ' ▲' : ' ▼';
    };

    const handleDownloadReport = async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('認証トークンが見つかりません。再度ログインしてください。');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/reports/domain/${domainId}/pdf`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${domain?.name || 'domain'}_report.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
            } else {
                const errorData = await response.json();
                alert(`レポートのダウンロードに失敗しました: ${errorData.msg}`);
            }
        } catch (err: any) {
            alert(`エラーが発生しました: ${err.message}`);
        }
    };

    const handleDeleteDomain = async () => {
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
                    window.location.href = '/domains';
                } else {
                    const errorData = await response.json();
                    alert(`ドメインの削除に失敗しました: ${errorData.msg}`);
                }
            } catch (err: any) {
                setError(err.message);
            }
        }
    };

    const handleDeleteFinding = async (findingId: number) => {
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
                    refetch();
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
                <main className="flex-1 p-8">
                    {!domain ? (
                        <div className="flex items-center justify-center h-screen text-medium-text">ドメインが見つかりません。</div>
                    ) : (
                        <>
                            <Link to="/domains">
                                <Button variant="secondary" outline size="small" className="mb-4">ドメイン一覧に戻る</Button>
                            </Link>

                            <h2 className="text-3xl font-bold text-light-text mb-6">ドメイン詳細</h2>
                            <ErrorMessage message={error || apiError} />
                            <div className="flex flex-wrap gap-2 mb-4">
                                <Link to={`/domains/${domain.id}/edit`}>
                                    <Button variant="primary">編集</Button>
                                </Link>
                                <Link to={`/reports/domain/${domain.id}`}>
                                    <Button variant="primary">ドメインレポート生成</Button>
                                </Link>
                                <Button variant="secondary" onClick={handleDownloadReport}>レポートをダウンロード</Button>
                                {isAdmin && (
                                    <Button
                                        variant="danger"
                                        onClick={handleDeleteDomain}
                                    >
                                        ドメイン削除
                                    </Button>
                                )}
                            </div>
                            <div className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm mb-6">
                                <h3 className="text-xl font-bold text-light-text mb-4">{domain?.name}</h3>
                                <p className="mb-2 text-light-text"><strong>説明:</strong> {domain?.description}</p>
                                <p className="text-light-text"><strong>URL:</strong> <a href={domain?.url} target="_blank" rel="noopener noreferrer">{domain?.url}</a></p>
                                <p className="text-light-text">診断期間: {domain?.start_date ? new Date(domain.start_date).toLocaleDateString() : ''} 〜 {domain?.end_date ? new Date(domain.end_date).toLocaleDateString() : ''}</p>
                                <p className="text-light-text">検査実施項目:</p>
                                <ul className="list-disc list-inside ml-4 text-light-text">
                                    {domain?.survey_items.map((item, index) => (
                                        <li key={index}>{item}</li>
                                    ))}
                                </ul>
                            </div>

                            <h2 className="text-3xl font-bold text-light-text mb-6">関連するFinding</h2>
                            <div className="flex flex-wrap gap-2 mb-4">
                                <Link to={`/domains/${domain.id}/add-finding`}>
                                    <Button variant="primary">Findingの作成</Button>
                                </Link>
                            </div>

                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHeaderCell>タイトル</TableHeaderCell>
                                        <TableHeaderCell>URL</TableHeaderCell>
                                        <TableHeaderCell className="text-center cursor-pointer" onClick={() => handleSort('risk_level')}>危険度{getSortIndicator('risk_level')}</TableHeaderCell>
                                        <TableHeaderCell className="text-center cursor-pointer" onClick={() => handleSort('severity')}>被害度{getSortIndicator('severity')}</TableHeaderCell>
                                        <TableHeaderCell className="text-center cursor-pointer" onClick={() => handleSort('feasibility')}>実現度{getSortIndicator('feasibility')}</TableHeaderCell>
                                        <TableHeaderCell className="text-center cursor-pointer" onClick={() => handleSort('assigned_user')}>担当者{getSortIndicator('assigned_user')}</TableHeaderCell>
                                        <TableHeaderCell className="text-center cursor-pointer" onClick={() => handleSort('reviewer_user')}>レビュア{getSortIndicator('reviewer_user')}</TableHeaderCell>
                                        <TableHeaderCell className="text-center cursor-pointer" onClick={() => handleSort('status')}>進捗状況{getSortIndicator('status')}</TableHeaderCell>
                                        <TableHeaderCell className="text-center">操作</TableHeaderCell>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sortedFindings.length > 0 ? (
                                        sortedFindings.map((finding) => (
                                            <TableRow key={finding.id}>
                                                <TableCell>
                                                    <Link to={`/findings/${finding.id}`}>
                                                        {finding.not_found && '[未検出]'}
                                                        {finding.title}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="text-light-text">
                                                    {finding.locations.map((location, index) => (
                                                        <span key={index}>{location.url} </span>
                                                    ))}
                                                </TableCell>
                                                <TableCell className="text-center text-light-text">{finding.risk_level}</TableCell>
                                                <TableCell className="text-center text-light-text">{finding.severity}</TableCell>
                                                <TableCell className="text-center text-light-text">{finding.feasibility}</TableCell>
                                                <TableCell className="text-center text-light-text">
                                                    {finding.assigned_user ? finding.assigned_user.username : '未設定'}
                                                </TableCell>
                                                <TableCell className="text-center text-light-text">
                                                    {finding.reviewer_user ? finding.reviewer_user.username : '未設定'}
                                                </TableCell>
                                                <TableCell className="text-center text-light-text">{finding.status}</TableCell>
                                                <TableCell className="text-center">
                                                    {isAdmin && (
                                                        <Button
                                                            variant="danger"
                                                            outline
                                                            size="small"
                                                            onClick={() => handleDeleteFinding(finding.id)}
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
                        </>
                    )}
                </main>
            )}
        </>
    );
};

export default DomainDetailPage;
