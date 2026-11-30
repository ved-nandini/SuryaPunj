import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthGateModal } from './components/AuthGateModal';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { KarmaLayout } from './layouts/KarmaLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { HomePage } from './pages/HomePage';
import { KarmaDirectoryPage } from './pages/karma/KarmaDirectoryPage';
import { KarmaFeedPage } from './pages/karma/KarmaFeedPage';
import { KarmaFormsPage } from './pages/karma/KarmaFormsPage';
import { KarmaVideosPage } from './pages/karma/KarmaVideosPage';
import { ProfilePage } from './pages/ProfilePage';

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AuthGateModal />
          <Routes>
            <Route path="/" element={<HomePage />} />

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
