import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthGateModal } from './components/AuthGateModal';
import { UserOnboardingModal } from './components/UserOnboardingModal';
import { AuthProvider, getStaffAdminLandingRoute, useAuth } from './context/AuthContext';
import { EditorModeProvider, useEditorMode } from './context/EditorModeContext';
import { LanguageProvider } from './context/LanguageContext';
import { HomePage } from './pages/HomePage';

const KarmaLayout = lazy(() =>
  import('./layouts/KarmaLayout').then((m) => ({ default: m.KarmaLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const KarmaDirectoryPage = lazy(() =>
  import('./pages/karma/KarmaDirectoryPage').then((m) => ({ default: m.KarmaDirectoryPage }))
);
const KarmaFeedPage = lazy(() =>
  import('./pages/karma/KarmaFeedPage').then((m) => ({ default: m.KarmaFeedPage }))
);
const KarmaFormsPage = lazy(() =>
  import('./pages/karma/KarmaFormsPage').then((m) => ({ default: m.KarmaFormsPage }))
);
const KarmaVideosPage = lazy(() =>
  import('./pages/karma/KarmaVideosPage').then((m) => ({ default: m.KarmaVideosPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const PublicRegisterPage = lazy(() =>
  import('./pages/PublicRegisterPage').then((m) => ({ default: m.PublicRegisterPage }))
);
const SegmentWorkspacePage = lazy(() =>
  import('./pages/SegmentWorkspacePage').then((m) => ({ default: m.SegmentWorkspacePage }))
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-sanstha-pattern px-4">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-200 border-t-amber-700" />
    </div>
  );
}

function RoleAutoRouter() {
  const { user, loading, isStaffOrAdmin } = useAuth();
  const { editorMode } = useEditorMode();
  const location = useLocation();
  const navigate = useNavigate();
  const autoRoutedUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (loading || !user) {
      if (!user) autoRoutedUidRef.current = null;
      return;
    }
    if (!isStaffOrAdmin || editorMode) return;
    if (autoRoutedUidRef.current === user.uid) return;
    autoRoutedUidRef.current = user.uid;

    if (location.pathname === '/') {
      navigate(getStaffAdminLandingRoute(user), { replace: true });
    }
  }, [loading, user, isStaffOrAdmin, editorMode, location.pathname, navigate]);

  return null;
}

export function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/';
  return (
    <LanguageProvider>
      <AuthProvider>
        <EditorModeProvider>
          <BrowserRouter basename={basename}>
            <AppRoutesOrConfigError />
          </BrowserRouter>
        </EditorModeProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

function AppRoutesOrConfigError() {
  const { configurationError } = useAuth();

  if (configurationError) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
        <div
          role="alert"
          className="w-full max-w-lg rounded-3xl border border-red-200 bg-white p-6 shadow-lg"
        >
          <h1 className="text-lg font-extrabold text-red-800">
            Firebase Configuration Required / फ़ायरबेस कॉन्फ़िगरेशन आवश्यक
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {configurationError}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Production mode refuses to silently fall back to local demo seed data. Configure all required{' '}
            <code>VITE_FIREBASE_*</code> environment variables before building.
          </p>
        </div>
      </main>
    );
  }

  return (
    <>
      <RoleAutoRouter />
      <AuthGateModal />
      <UserOnboardingModal />
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<HomePage />} />
          <Route path="/register" element={<PublicRegisterPage />} />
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
      </Suspense>
    </>
  );
}

export default App;
