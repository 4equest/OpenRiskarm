import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom'; // OutletとuseLocationをインポート
import Sidebar from './Sidebar';

interface LayoutProps {
  isAdmin: boolean;
  currentUserId: number | null;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ isAdmin, currentUserId, onLogout }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    const savedState = localStorage.getItem('isSidebarOpen');
    return savedState ? JSON.parse(savedState) : true;
  });

  useEffect(() => {
    localStorage.setItem('isSidebarOpen', JSON.stringify(isSidebarOpen));
  }, [isSidebarOpen]);

  const mainContentMarginClass = isSidebarOpen ? 'ml-0' : 'ml-0';
  const location = useLocation(); // 現在のパスを取得

  // サイドバーを表示しないパスのリスト
  const noSidebarPaths = ['/reports/finding', '/reports/domain'];

  // 現在のパスがサイドバーを表示しないパスのいずれかで始まるかどうかをチェック
  const shouldShowSidebar = !noSidebarPaths.some(path => location.pathname.startsWith(path));

  return (
    <div className="flex min-h-screen bg-dark-bg grid-pattern">
      {shouldShowSidebar && (
        <Sidebar
          isAdmin={isAdmin}
          currentUserId={currentUserId}
          onLogout={onLogout}
          isSidebarOpen={isSidebarOpen}
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />
      )}
      <div className={`flex-1 transition-all duration-300 ${shouldShowSidebar ? mainContentMarginClass : 'ml-0 w-full'}`}>
        <Outlet /> {/* childrenの代わりにOutletをレンダリング */}
      </div>
    </div>
  );
};

export default Layout;
