import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthGateModal } from './components/AuthGateModal';
import { UserOnboardingModal } from './components/UserOnboardingModal';
import { AuthProvider, getStaffAdminLandingRoute, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { KarmaLayout } from './layouts/KarmaLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { HomePage } from './pages/HomePage';
import { KarmaDirectoryPage } from './pages/karma/KarmaDirectoryPage';
import { KarmaFeedPage } from './pages/karma/KarmaFeedPage';
import { KarmaFormsPage } from './pages/karma/KarmaFormsPage';
import { KarmaVideosPage } from './pages/karma/KarmaVideosPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProfileUpdateLinkPage } from './pages/ProfileUpdateLinkPage';
import { PublicRegisterPage } from './pages/PublicRegisterPage';
import { SegmentWorkspacePage } from './pages/SegmentWorkspacePage';

function RoleAutoRouter() {
  const { user, loading, isStaffOrAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const autoRoutedUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (loading || !user) {
      if (!user) autoRoutedUidRef.current = null;
      return;
    }
    if (!isStaffOrAdmin) return;
    if (autoRoutedUidRef.current === user.uid) return;
    autoRoutedUidRef.current = user.uid;

    if (location.pathname.startsWith('/profile-update/')) return;
    if (location.pathname === '/') {
      navigate(getStaffAdminLandingRoute(user), { replace: true });
    }
  }, [loading, user, isStaffOrAdmin, location.pathname, navigate]);

  return null;
}

function GlobalAuthModals() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/profile-update/')) {
    return null;
  }
  return (
    <>
      <AuthGateModal />
      <UserOnboardingModal />
    </>
  );
}

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <RoleAutoRouter />
          <GlobalAuthModals />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/register" element={<PublicRegisterPage />} />
            <Route path="/profile-update/:token" element={<ProfileUpdateLinkPage />} />
            <Route path="/signup" element={<Navigate to="/register" replace />} />

            <Route path="/segment/:segmentId" element={<SegmentWorkspacePage />} />

            <Route path="/karma" element={<KarmaLayout />}>
              <Route index element={<Navigate to="/karma/feed" replace />} />
              <Route path="feed" element={<KarmaFeedPage />} />
              <Route path="videos" element={<KarmaVideosPage />} />
              <Route path="forms" element={<KarmaFormsPage />} />
              <Route path="directory" element={<KarmaDirectoryPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
