import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { AppResponsiveShell } from './AppResponsiveShell';
import { BottomNav } from './BottomNav';
import { TopBar } from './TopBar';
import { HomePage } from '../pages/HomePage';
import { KarmaLayout } from '../layouts/KarmaLayout';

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
            <Route
              path="/karma"
              element={<KarmaLayout />}
            >
              <Route path="feed" element={<div>Karma Feed Content</div>} />
              <Route path="videos" element={<div>Karma Videos Content</div>} />
            </Route>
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

describe('Global Responsive Navigation (AppResponsiveShell, TopBar, BottomNav)', () => {
  it('renders desktop horizontal primary nav in header (hidden on mobile) and mobile bottom nav (hidden on desktop)', () => {
    renderWithProviders('/shell-test');

    const desktopNav = screen.getByTestId('desktop-primary-nav');
    expect(desktopNav).toBeInTheDocument();
    expect(desktopNav.className).toContain('hidden');
    expect(desktopNav.className).toContain('md:flex');

    const mobileNav = screen.getByTestId('mobile-bottom-nav');
    expect(mobileNav).toBeInTheDocument();
    expect(mobileNav.className).toContain('md:hidden');
  });

  it('supports Karma and Projects dropdown menus in desktop top header and More drawer on mobile', () => {
    renderWithProviders('/shell-test');

    const karmaTrigger = screen.getByRole('button', { name: /कर्मा पोर्टल|Karma/i });
    expect(karmaTrigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(karmaTrigger);
    expect(karmaTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/होम फीड|Home Feed/i)).toBeInTheDocument();

    const projectsTrigger = screen.getByRole('button', { name: /प्रकल्प|Projects/i });
    fireEvent.click(projectsTrigger);
    expect(projectsTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/Surya Punj Educational Academy|सूर्यापुंज एजुकेशनल एकेडमी/i)
    ).toBeInTheDocument();

    const moreButton = screen.getByRole('button', { name: /अधिक|More/i });
    fireEvent.click(moreButton);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('preserves HomePage Sanstha intro and View All Prakalp flow inside responsive shell', () => {
    renderWithProviders('/');

    expect(screen.getByTestId('desktop-primary-nav')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-bottom-nav')).toBeInTheDocument();

    const viewPrakalpBtn = screen.getByRole('button', { name: /सभी प्रकल्प देखें|View All Prakalp/i });
    fireEvent.click(viewPrakalpBtn);
    expect(screen.getByText(/कर्मा — क्षत्रिय राजपूत एकता सम्मेलन|Karma — Kshatriya Rajput Ekta Sammelan/i)).toBeInTheDocument();
  });

  it('ensures BottomNav has md:hidden and TopBar has desktop header nav', () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/karma/feed']}>
            <TopBar title="Karma" />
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
  });

  it('closes Karma and Projects dropdown menus on Escape key and outside click', () => {
    renderWithProviders('/shell-test');

    const karmaTrigger = screen.getByRole('button', { name: /कर्मा पोर्टल|Karma/i });
    fireEvent.click(karmaTrigger);
    expect(karmaTrigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(karmaTrigger).toHaveAttribute('aria-expanded', 'false');

    const projectsTrigger = screen.getByRole('button', { name: /प्रकल्प|Projects/i });
    fireEvent.click(projectsTrigger);
    expect(projectsTrigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.pointerDown(document.body);
    expect(projectsTrigger).toHaveAttribute('aria-expanded', 'false');
  });
});
