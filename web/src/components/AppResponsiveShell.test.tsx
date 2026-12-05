import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/firebase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/firebase')>();
  return {
    ...actual,
    isExplicitDemoMode: true,
    firebaseConfigError: null,
  };
});

import { AuthProvider } from '../context/AuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { KarmaLayout } from '../layouts/KarmaLayout';
import { HomePage } from '../pages/HomePage';
import { ProfilePage } from '../pages/ProfilePage';
import { AppResponsiveShell } from './AppResponsiveShell';
import { BottomNav } from './BottomNav';
import { TopBar } from './TopBar';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderWithProviders(initialPath = '/') {
  return render(
    <LanguageProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/karma" element={<KarmaLayout />}>
              <Route path="feed" element={<div>Karm Feed Content</div>} />
              <Route path="videos" element={<div>Karm Videos Content</div>} />
              <Route path="forms" element={<div>Karm Forms Content</div>} />
              <Route path="directory" element={<div>Karm Directory Content</div>} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            <Route
              path="/segment/:segmentId"
              element={
                <AppResponsiveShell showBack backTo="/" title="Segment Test">
                  <main>Segment Content</main>
                </AppResponsiveShell>
              }
            />
            <Route
              path="/shell-test"
              element={
                <AppResponsiveShell title="Test Shell">
                  <main>Main Content</main>
                </AppResponsiveShell>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}

describe('Systematic Responsive Navigation & Role Profile Boundaries', () => {
  it('renders single-layer desktop top header (hidden on mobile) and single mobile bottom footer (hidden on desktop)', () => {
    renderWithProviders('/shell-test');

    const desktopNav = screen.getByTestId('desktop-primary-nav');
    expect(desktopNav).toBeInTheDocument();
    expect(desktopNav.className).toContain('hidden');
    expect(desktopNav.className).toContain('md:flex');

    const mobileNav = screen.getByTestId('mobile-bottom-nav');
    expect(mobileNav).toBeInTheDocument();
    expect(mobileNav.className).toContain('md:hidden');

    // Ensure no legacy dropdown triggers or duplicate More drawer remain
    expect(screen.queryByRole('button', { name: /कर्मा पोर्टल|प्रकल्प/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /अधिक|More/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('standardizes Karm & Suryapunj Educational Academy names and renders zero duplicate nav labels on HomePage', () => {
    renderWithProviders('/');

    const desktopLinks = within(screen.getByTestId('desktop-primary-nav'))
      .queryAllByRole('link')
      .map((el) => el.textContent?.trim());
    expect(new Set(desktopLinks).size).toBe(desktopLinks.length);
    expect(desktopLinks).not.toContain('होम');

    const viewPrakalpBtn = screen.getByRole('button', {
      name: /सभी प्रकल्प देखें|View All Prakalp/i,
    });
    fireEvent.click(viewPrakalpBtn);

    expect(
      screen.getByText(/कर्म — क्षत्रिय राजपूत एकता सम्मेलन|Karm — Kshatriya Rajput Ekta Sammelan/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/सूर्यपुंज एजुकेशनल एकेडमी|Suryapunj Educational Academy/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/कर्मा|सूर्यापुंज/)).not.toBeInTheDocument();
  });

  it('enforces Master Admin -> Admin -> Staff switcher access while blocking segment switching inside User Profile', async () => {
    localStorage.setItem(
      'suryapunj_demo_user',
      JSON.stringify({
        uid: 'master_qa',
        email: 'suryapunj.official@gmail.com',
        displayName: 'Master QA',
        role: 'master_admin',
        assignedSegments: ['all'],
        karmaDirectoryPaid: true,
        language: 'hi',
        createdAt: new Date().toISOString(),
        onboardingCompleted: true,
      })
    );

    renderWithProviders('/karma/profile');

    // Desktop nav should NOT duplicate Profile inside primary nav
    const desktopPrimary = screen.getByTestId('desktop-primary-nav');
    expect(within(desktopPrimary).queryByText(/प्रोफ़ाइल|Profile/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('desktop-profile-link')).toBeInTheDocument();

    // Master Admin view has role switcher + full Prakalp switcher + Master Control panel
    expect(await screen.findByTestId('master-role-switcher')).toBeInTheDocument();
    expect(screen.getByTestId('profile-segment-switcher')).toBeInTheDocument();
    expect(screen.getByTestId('admin-inline-panel-section')).toBeInTheDocument();

    // Switch preview to Staff -> shows Staff Operations & scoped switcher
    const switcher = screen.getByTestId('master-role-switcher');
    fireEvent.click(within(switcher).getByRole('button', { name: /स्टाफ|Staff/i }));
    expect(screen.getByTestId('staff-operations-card')).toBeInTheDocument();
    expect(screen.getByTestId('profile-segment-switcher')).toBeInTheDocument();

    // Switch preview to User -> segment switcher MUST disappear and Home note appears
    fireEvent.click(within(switcher).getByRole('button', { name: /यूज़र|User/i }));
    expect(screen.queryByTestId('profile-segment-switcher')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-inline-panel-section')).not.toBeInTheDocument();
    expect(screen.getByTestId('user-home-navigation-note')).toBeInTheDocument();
  });

  it('ensures TopBar uses Karm naming and BottomNav stays md:hidden', () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/karma/feed']}>
            <TopBar title="Karm" />
            <BottomNav />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    const mobileBottom = screen.getByLabelText('Karma Mobile Navigation');
    expect(mobileBottom.className).toContain('md:hidden');

    const desktopHeaderNav = screen.getByLabelText('Primary Header Navigation');
    expect(desktopHeaderNav.className).toContain('hidden');
    expect(desktopHeaderNav.className).toContain('md:flex');
    expect(within(desktopHeaderNav).getByText(/कर्म|Karm/i)).toBeInTheDocument();
    expect(within(desktopHeaderNav).queryByText(/कर्मा/)).not.toBeInTheDocument();
  });
});
