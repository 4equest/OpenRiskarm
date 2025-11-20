import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from './constants';

interface AuthContextType {
    isAuthenticated: boolean;
    isAdmin: boolean;
    currentUserId: number | null;
    loading: boolean; // loadingプロパティを追加
    login: (token: string, isAdmin: boolean, userId: number) => void;
    logout: () => Promise<void>;
    checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
    const [isAdmin, setIsAdmin] = useState<boolean>(false);
    const [currentUserId, setCurrentUserId] = useState<number | null>(null);
    const [loading, setLoading] = useState<boolean>(true); // loadingステートを追加
    const navigate = useNavigate();

    useEffect(() => {
        const initializeAuth = async () => {
            await checkAuth();
            setLoading(false); // 初期チェック完了後にローディングをfalseにする
        };
        initializeAuth();
    }, []);

    const login = (token: string, admin: boolean, userId: number) => {
        localStorage.setItem('token', token);
        localStorage.setItem('isAdmin', String(admin));
        localStorage.setItem('currentUserId', String(userId));
        setIsAuthenticated(true);
        setIsAdmin(admin);
        setCurrentUserId(userId);
        navigate('/domains'); // ログイン成功後に/domainsへリダイレクト
    };

    const logout = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('ログアウトに失敗しました:', errorData.msg || '不明なエラー');
            }
        } catch (err) {
            console.error('ネットワークエラーまたはログアウト失敗:', err);
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('isAdmin');
            localStorage.removeItem('currentUserId');
            setIsAuthenticated(false);
            setIsAdmin(false);
            setCurrentUserId(null);
            navigate('/login');
        }
    };

    const checkAuth = async () => {
        const token = localStorage.getItem('token');
        const storedIsAdmin = localStorage.getItem('isAdmin');
        const storedUserId = localStorage.getItem('currentUserId');

        if (token && storedIsAdmin && storedUserId) {
            try {
                const response = await fetch(`${API_BASE_URL}/check_auth`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });

                if (response.ok) {
                    setIsAuthenticated(true);
                    setIsAdmin(storedIsAdmin === 'true');
                    setCurrentUserId(Number(storedUserId));
                    // ログインページ以外からのリロードの場合、現在のページに留まる
                    if (window.location.pathname === '/login') {
                        navigate('/domains');
                    }
                } else {
                    // トークンが無効な場合はログアウト
                    await logout();
                }
            } catch (err) {
                console.error('認証チェック中にエラーが発生しました:', err);
                await logout();
            }
        } else {
            setIsAuthenticated(false);
            setIsAdmin(false);
            setCurrentUserId(null);
            // トークンがない場合、ログインページにリダイレクト
            if (window.location.pathname !== '/login') {
                navigate('/login');
            }
        }
    };

    return (
        <AuthContext.Provider value={{ isAuthenticated, isAdmin, currentUserId, loading, login, logout, checkAuth }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
