import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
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

const AdminUserListPage: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [error, setError] = useState<string | null>(null); // フォーム送信時のエラー用
    const { isAdmin, currentUserId, logout } = useAuth();

    const fetchUsersData = useCallback(async (token: string) => {
        const response = await fetch('/api/admin/users', {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('ユーザーリストの取得に失敗しました。');
        }
        return await response.json();
    }, []);

    const { data: fetchedUsers, loading, error: apiError } = useApiData<User[]>({
        fetchFunction: fetchUsersData,
    });

    useEffect(() => {
        if (fetchedUsers) {
            setUsers(fetchedUsers);
        }
    }, [fetchedUsers]);

    const handleDelete = async (userId: string) => {
        if (confirmDelete()) {
            try {
                const response = await fetch(`/api/admin/users/${userId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (!response.ok) {
                    throw new Error('ユーザーの削除に失敗しました。');
                }
                setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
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
                    <h2 className="text-3xl font-bold text-light-text mb-6">ユーザー管理</h2>

                    <div className="mb-4">
                        <Link to="/admin/users/create">
                            <Button variant="primary">新規ユーザー作成</Button>
                        </Link>
                    </div>
                    <ErrorMessage message={error || apiError} />
                    <Table className="mt-6">
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>ユーザー名</TableHeaderCell>
                                <TableHeaderCell>管理者権限</TableHeaderCell>
                                <TableHeaderCell>操作</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.length > 0 ? (
                                users.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell className="text-light-text">{user.username}</TableCell>
                                        <TableCell className="text-light-text">{user.is_admin ? 'Yes' : 'No'}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="danger"
                                                outline
                                                size="small"
                                                onClick={() => handleDelete(user.id)}
                                            >
                                                削除
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center text-medium-text">ユーザーが見つかりませんでした。</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </main>
            )}
        </>
    );
};

export default AdminUserListPage;
