import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaHome, FaListAlt, FaPlus, FaCog, FaTrash, FaUser, FaBars, FaSignOutAlt } from 'react-icons/fa'; // FaSignOutAltを追加

interface SidebarProps {
    isAdmin: boolean;
    currentUserId: number | null;
    onLogout: () => void;
    isSidebarOpen: boolean; // 追加
    toggleSidebar: () => void; // 追加
}

const Sidebar: React.FC<SidebarProps> = ({ isAdmin, currentUserId, onLogout }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
        const savedState = localStorage.getItem('isSidebarOpen');
        return savedState ? JSON.parse(savedState) : true;
    });

    useEffect(() => {
        localStorage.setItem('isSidebarOpen', JSON.stringify(isSidebarOpen));
    }, [isSidebarOpen]);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const sidebarWidthClass = isSidebarOpen ? 'w-48' : 'w-16';
    const mainContentMarginClass = isSidebarOpen ? 'ml-0' : 'ml-0';

    const NavItem: React.FC<{ to: string; icon: React.ElementType; label: string }> = ({ to, icon: Icon, label }) => (
        <Link to={to} className={`flex items-center py-2 hover:bg-primary-light transition-colors duration-200 ${isSidebarOpen ? 'px-4 justify-start' : 'px-0 justify-center'}`}>
            <div className={isSidebarOpen ? '' : 'mx-auto'}>
                <Icon size="1.25em" color="var(--light-text)" /> {/* sizeとcolorプロパティを使用 */}
            </div>
            {isSidebarOpen && <span className="ml-3 text-sm font-medium whitespace-nowrap overflow-hidden">{label}</span>}
        </Link>
    );

    return (
        <div className={`${sidebarWidthClass} transition-all duration-300`}>
            <aside className={`${sidebarWidthClass} bg-dark-bg text-light-text min-h-screen fixed flex flex-col transition-all duration-300 z-50`}>
                <div className={`p-4 flex items-center ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
                    {isSidebarOpen && <h1 className="text-2xl font-bold">Riskarm</h1>}
                    <button onClick={toggleSidebar} className="p-2 rounded hover:bg-primary-light text-medium-text">
                        <FaBars size="1.25em" />
                    </button>
                </div>
                <nav className="mt-8 flex-1">
                    <NavItem to="/domains" icon={FaListAlt} label="ドメイン一覧" />
                    <NavItem to="/findings" icon={FaListAlt} label="Finding一覧" />
                    <NavItem to="/templates" icon={FaListAlt} label="テンプレート一覧" />
                    {currentUserId && (
                        <>
                            <NavItem to={`/user/${currentUserId}/findings`} icon={FaUser} label="担当Finding一覧" />
                            <NavItem to={`/user/${currentUserId}/reviews`} icon={FaUser} label="レビュー待ち一覧" />
                        </>
                    )}
                    {isAdmin && (
                        <>
                            <NavItem to="/admin/users" icon={FaUser} label="ユーザー一覧" />
                            <NavItem to="/admin/settings" icon={FaCog} label="設定" />
                            <NavItem to="/admin/deleted-items" icon={FaTrash} label="削除済みアイテム" />
                        </>
                    )}
                </nav>
                <div className="p-4">
                    <button onClick={onLogout} className={`flex items-center w-full text-left py-2 hover:bg-primary-light transition-colors duration-200 ${isSidebarOpen ? 'px-4 justify-start' : 'px-0 justify-center'}`}>
                        <div className={isSidebarOpen ? '' : 'mx-auto'}>
                            <FaSignOutAlt size="1.25em" color="var(--light-text)" />
                        </div>
                        {isSidebarOpen && <span className="ml-3 text-sm font-medium whitespace-nowrap overflow-hidden">ログアウト</span>}
                    </button>
                </div>
            </aside>
            {/* メインコンテンツの余白を調整するためのダミーdiv */}
            <div className={`${mainContentMarginClass} transition-all duration-300`}></div>
        </div>
    );
};

export default Sidebar;
