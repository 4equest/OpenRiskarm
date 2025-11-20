import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import UserFindingsPage from './pages/UserFindingsPage';
import UserReviewsPage from './pages/UserReviewsPage';
import AdminSettingsPage from './pages/AdminSettingsPage';
import AdminUserCreatePage from './pages/AdminUserCreatePage';
import AdminUserListPage from './pages/AdminUserListPage';
import AdminDeletedItemsPage from './pages/AdminDeletedItemsPage';
import DomainBulkAddPage from './pages/DomainBulkAddPage';
import DomainAddPage from './pages/DomainAddPage';
import DomainDetailPage from './pages/DomainDetailPage';
import DomainEditPage from './pages/DomainEditPage';
import FindingAddPage from './pages/FindingAddPage';
import DomainListPage from './pages/DomainListPage';
import FindingDetailPage from './pages/FindingDetailPage';
import FindingEditPage from './pages/FindingEditPage';
import FindingListPage from './pages/FindingListPage';
import ReportPreviewPage from './pages/ReportPreviewPage';
import FullReportPreviewPage from './pages/FullReportPreviewPage';
import TemplateAddPage from './pages/TemplateAddPage';
import TemplateDetailPage from './pages/TemplateDetailPage';
import TemplateEditPage from './pages/TemplateEditPage';
import TemplateListPage from './pages/TemplateListPage';
import { useAuth } from './utils/auth.tsx';
import Layout from './components/Layout';
import LoadingSpinner from './components/LoadingSpinner';

function App() {
  const { isAuthenticated, loading, isAdmin, currentUserId, logout } = useAuth();

  if (loading) {
    return <LoadingSpinner size="large" />;
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {isAuthenticated ? (
        <Route element={<Layout isAdmin={isAdmin} currentUserId={currentUserId} onLogout={logout} />}>
          <Route path="/domains" element={<DomainListPage />} />
          <Route path="/domains/add" element={<DomainAddPage />} />
          <Route path="/domains/bulk-add" element={<DomainBulkAddPage />} />
          <Route path="/domains/:domainId" element={<DomainDetailPage />} />
          <Route path="/domains/:domainId/edit" element={<DomainEditPage />} />
          <Route path="/domains/:domainId/add-finding" element={<FindingAddPage />} />
          <Route path="/findings" element={<FindingListPage />} />
          <Route path="/findings/:findingId" element={<FindingDetailPage />} />
          <Route path="/findings/:findingId/edit" element={<FindingEditPage />} />
          <Route path="/templates" element={<TemplateListPage />} />
          <Route path="/templates/add" element={<TemplateAddPage />} />
          <Route path="/templates/:templateId" element={<TemplateDetailPage />} />
          <Route path="/templates/:templateId/edit" element={<TemplateEditPage />} />
          <Route path="/admin/users" element={<AdminUserListPage />} />
          <Route path="/admin/users/create" element={<AdminUserCreatePage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
          <Route path="/admin/deleted-items" element={<AdminDeletedItemsPage />} />
          <Route path="/user/:userId/findings" element={<UserFindingsPage />} />
          <Route path="/user/:userId/reviews" element={<UserReviewsPage />} />
          <Route path="/" element={<Navigate to="/domains" replace />} />
        </Route>
      ) : (
        <Route path="*" element={<Navigate to="/login" replace />} />
      )}
      {/* Report関連のページはSidebarやLayoutの管理外なので、Layoutでラップしない */}
      <Route path="/reports/finding/:findingId" element={<ReportPreviewPage />} />
      <Route path="/reports/domain/:domainId" element={<FullReportPreviewPage />} />
    </Routes>
  );
}

export default App;
