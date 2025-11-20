import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../utils/auth';

interface UseApiDataOptions<T> {
    fetchFunction: (token: string) => Promise<T>;
    initialData?: T;
    dependencies?: React.DependencyList;
    skip?: boolean; // API呼び出しをスキップするかどうか
}

interface UseApiDataResult<T> {
    data: T | undefined;
    loading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
}

export const useApiData = <T>(options: UseApiDataOptions<T>): UseApiDataResult<T> => {
    const { fetchFunction, initialData, dependencies = [], skip = false } = options;
    const [data, setData] = useState<T | undefined>(initialData);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const { isAuthenticated } = useAuth();

    const fetchData = useCallback(async () => {
        if (skip || !isAuthenticated) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('認証トークンが見つかりません。');
            }
            const result = await fetchFunction(token);
            setData(result);
        } catch (err: any) {
            setError(err.message || 'データの取得に失敗しました。');
        } finally {
            setLoading(false);
        }
    }, [fetchFunction, isAuthenticated, skip]);

    useEffect(() => {
        fetchData();
    }, [isAuthenticated, skip, ...dependencies]);

    return { data, loading, error, refetch: fetchData };
};