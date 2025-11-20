import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { Domain } from '../types/Domain';
import type { Finding } from '../types/Finding';
import { API_BASE_URL } from '../utils/constants';
import { useApiData } from '../hooks/useApiData';
import { useAuth } from '../utils/auth';
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '../components/Table';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';

const fetchDeletedDomains = async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/domains?show_deleted=true`, {
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    });
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
};

const fetchDeletedFindings = async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/findings?show_deleted=true`, {
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    });
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
};

const AdminDeletedItemsPage: React.FC = () => {
    const { isAdmin, currentUserId, logout } = useAuth();

    const { data: domains, loading: domainsLoading, error: domainsError, refetch: fetchDomains } = useApiData<Domain[]>({
        fetchFunction: fetchDeletedDomains,
        initialData: [],
    });
    const { data: findings, loading: findingsLoading, error: findingsError, refetch: fetchFindings } = useApiData<Finding[]>({
        fetchFunction: fetchDeletedFindings,
        initialData: [],
    });

    useEffect(() => {
        fetchDomains();
        fetchFindings();
    }, [fetchDomains, fetchFindings]);

    const handleRestoreDomain = async (domainId: number) => {
        if (window.confirm('このドメインを復元してもよろしいですか？')) {
            try {
                const response = await fetch(`${API_BASE_URL}/domains/${domainId}/restore`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (response.ok) {
                    alert('ドメインが復元されました。');
                    fetchDomains();
                } else {
                    const errorData = await response.json();
                    alert(`ドメインの復元に失敗しました: ${errorData.msg}`);
                }
            } catch (error) {
                console.error('Error restoring domain:', error);
                alert('ドメインの復元中にエラーが発生しました。');
            }
        }
    };

    const handleRestoreFinding = async (findingId: number) => {
        if (window.confirm('このFindingを復元してもよろしいですか？')) {
            try {
                const response = await fetch(`${API_BASE_URL}/findings/${findingId}/restore`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (response.ok) {
                    alert('Findingが復元されました。');
                    fetchFindings();
                } else {
                    const errorData = await response.json();
                    alert(`Findingの復元に失敗しました: ${errorData.msg}`);
                }
            } catch (error) {
                console.error('Error restoring finding:', error);
                alert('Findingの復元中にエラーが発生しました。');
            }
        }
    };

    const deletedDomains = domains?.filter(domain => domain.deleted) || [];
    const deletedFindings = findings?.filter(finding => finding.deleted) || [];

    return (
        <>
            {(domainsLoading || findingsLoading) ? (
                <LoadingSpinner />
            ) : (
                <main className="p-8">
                    {(domainsError || findingsError) && (
                        <div className="bg-dark-card p-4 rounded-md shadow-sm border border-danger-DEFAULT text-danger-DEFAULT mb-4">エラーが発生しました: {domainsError || findingsError}</div>
                    )}
                    <h1 className="text-2xl font-bold text-light-text mb-4">削除済みアイテム</h1>

                    <h2 className="text-xl font-semibold text-light-text mb-3">削除済みドメイン</h2>
                    {deletedDomains.length === 0 ? (
                        <p className="text-medium-text">削除されたドメインはありません。</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHeaderCell>ID</TableHeaderCell>
                                    <TableHeaderCell>名前</TableHeaderCell>
                                    <TableHeaderCell>削除日時</TableHeaderCell>
                                    <TableHeaderCell>アクション</TableHeaderCell>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {deletedDomains.map((domain) => (
                                    <TableRow key={domain.id}>
                                        <TableCell className="text-light-text">{domain.id}</TableCell>
                                        <TableCell className="text-light-text">{domain.name}</TableCell>
                                        <TableCell className="text-light-text">{domain.deleted_at ? new Date(domain.deleted_at).toLocaleString() : 'N/A'}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="success"
                                                size="small"
                                                onClick={() => handleRestoreDomain(domain.id)}
                                                className="mr-2"
                                            >
                                                復元
                                            </Button>
                                            <Link to={`/domains/${domain.id}`}>
                                                <Button variant="primary" size="small">詳細</Button>
                                            </Link>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}

                    <h2 className="text-xl font-semibold mt-8 mb-3 text-light-text">削除済みFinding</h2>
                    {deletedFindings.length === 0 ? (
                        <p className="text-medium-text">削除されたFindingはありません。</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHeaderCell>ID</TableHeaderCell>
                                    <TableHeaderCell>タイトル</TableHeaderCell>
                                    <TableHeaderCell>ドメイン</TableHeaderCell>
                                    <TableHeaderCell>削除日時</TableHeaderCell>
                                    <TableHeaderCell>アクション</TableHeaderCell>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {deletedFindings.map((finding) => (
                                    <TableRow key={finding.id}>
                                        <TableCell className="text-light-text">{finding.id}</TableCell>
                                        <TableCell className="text-light-text">{finding.title}</TableCell>
                                        <TableCell className="text-light-text">{finding.domain?.name || 'N/A'}</TableCell>
                                        <TableCell className="text-light-text">{finding.deleted_at ? new Date(finding.deleted_at).toLocaleString() : 'N/A'}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="success"
                                                size="small"
                                                onClick={() => handleRestoreFinding(finding.id)}
                                                className="mr-2"
                                            >
                                                復元
                                            </Button>
                                            <Link to={`/findings/${finding.id}`}>
                                                <Button variant="primary" size="small">詳細</Button>
                                            </Link>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </main>
            )}
        </>
    );
};

export default AdminDeletedItemsPage;
