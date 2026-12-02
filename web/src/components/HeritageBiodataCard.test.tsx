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
import {
  DIRECTORY_CSV_AUDIT_REPORT,
  SAMMELAN_DIRECTORY_2026,
} from '../data/sammelanDirectory2026';
import {
  computeBiodataCompleteness,
  NOT_AVAILABLE_TEXT,
} from '../lib/biodataCompleteness';
import { parseSpreadsheetRowsToMatrimonial } from '../lib/matrimonialImport';
import { KarmaDirectoryPage } from '../pages/karma/KarmaDirectoryPage';
import { KarmaFeedPage } from '../pages/karma/KarmaFeedPage';
import { PublicRegisterPage } from '../pages/PublicRegisterPage';
import type { KarmaSubmission } from '../types/models';
import { HeritageBiodataCard } from './HeritageBiodataCard';
import { MasterBiodataEditorModal } from './MasterBiodataEditorModal';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const SAMPLE_ENTRY: KarmaSubmission = {
  id: 'sample-1',
  refCode: 'JSP-MAT-9001',
  formType: 'matrimonial',
  submittedByUid: 'master',
  submittedByEmail: 'suryapunj.official@gmail.com',
  submittedByName: 'Master Admin',
  status: 'approved',
  createdAt: '2026-12-01T10:00:00+05:30',
  matrimonial: {
    serialNo: '01',
    submittedByRelation: 'father',
    gender: 'groom',
    candidateName: 'श्री मुकुल सिंह गौर',
    fatherName: 'संजय सिंह गौर',
    motherName: '—',
    dobOrAge: '03/11/1999',
    height: '5.10 फीट',
    complexion: 'गोरा',
    education: 'M.Tech Robotics & Automation engg.',
    gotraOrKul: 'भारद्वाज',
    mamaGotra: 'वत्स',
    occupation: 'नौकरी',
    monthlyIncome: '₹ 73,000',
    cityState: '101 Harihar apartment, Nagpur 440027',
    contactPhone: '8275868121',
    about: 'शीट क्रमांक (S.NO): 01',
  },
};

describe('Cream Heritage Matrimonial Directory, Excel Parser & Karm Home Feed', () => {
  it('hides missing motherName & internal sheet serials from End Users while showing them to Master Admin', () => {
    const onEdit = vi.fn();
    const { rerender } = render(
      <HeritageBiodataCard
        submission={SAMPLE_ENTRY}
        lang="hi"
        canMasterEdit={false}
        onEditByMaster={onEdit}
      />
    );

    expect(screen.queryByText('क्रमांक 01')).not.toBeInTheDocument();
    expect(screen.queryByText('JSP-MAT-9001')).not.toBeInTheDocument();
    expect(screen.queryByText('शीट क्रमांक (S.NO): 01')).not.toBeInTheDocument();
    expect(screen.queryByText('माता का नाम:')).not.toBeInTheDocument();

    const heroRow = screen.getByTestId('card-hero-row');
    expect(within(heroRow).getByText('श्री मुकुल सिंह गौर')).toBeInTheDocument();
    expect(within(heroRow).getByText('संजय सिंह गौर')).toBeInTheDocument();
    expect(within(heroRow).getByText('भारद्वाज')).toBeInTheDocument();
    expect(within(heroRow).queryByText('₹ 73,000')).not.toBeInTheDocument();

    const detailsSection = screen.getByTestId('card-details-section');
    expect(within(detailsSection).getByText('वत्स')).toBeInTheDocument();
    expect(within(detailsSection).getByText('₹ 73,000')).toBeInTheDocument();
    expect(within(detailsSection).getByText(/101 Harihar apartment/i)).toBeInTheDocument();
    expect(screen.getByText('फ़ोटो प्रतीक्षित')).toBeInTheDocument();
    expect(screen.queryByTestId('master-edit-biodata-btn')).not.toBeInTheDocument();

    rerender(
      <HeritageBiodataCard
        submission={SAMPLE_ENTRY}
        lang="hi"
        canMasterEdit
        onEditByMaster={onEdit}
      />
    );
    expect(screen.getByText('क्रमांक 01')).toBeInTheDocument();
    expect(screen.getByText('JSP-MAT-9001')).toBeInTheDocument();
    expect(screen.getByText('शीट क्रमांक (S.NO): 01')).toBeInTheDocument();
    const editBtn = screen.getByTestId('master-edit-biodata-btn');
    fireEvent.click(editBtn);
    expect(onEdit).toHaveBeenCalledWith(SAMPLE_ENTRY);
  }, 15000);

  it('parses tab-separated Excel biodata rows with blank photos and optional Mother Name fallback', () => {
    const tsv = [
      'क्रमांक\tपरिचय\tनाम\tपिता का नाम\tजन्म तिथि\tकद\tरंग\tशिक्षा\tगोत्र\tमामा का गोत्र\tव्यवसाय\tमासिक आय\tपता\tअभिभावक नं.',
      '01\tवधू परिचय\tकु. नम्रता सिंह ठाकुर\tदेवेन्द्र सिंह ठाकुर\t20/09/2004\t5.2 फीट\tगोरा\tB.Tech - CS\tकौशिक\tबैस\t—\t₹ 30,000\tबिरोदा, जिला-बुरहानपुर\t9755580777',
    ].join('\n');

    const parsed = parseSpreadsheetRowsToMatrimonial(tsv);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      serialNo: '01',
      gender: 'bride',
      candidateName: 'कु. नम्रता सिंह ठाकुर',
      fatherName: 'देवेन्द्र सिंह ठाकुर',
      motherName: '—',
      complexion: 'गोरा',
      mamaGotra: 'बैस',
      monthlyIncome: '₹ 30,000',
      photoUrl: undefined,
    });
  });

  it('displays Cream Heritage Directory & Master Admin photo editor action when signed in as Master Admin', async () => {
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

    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/karma/directory']}>
            <Routes>
              <Route path="/karma/directory" element={<KarmaDirectoryPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    expect(await screen.findByText('विवाह परिचय निर्देशिका')).toBeInTheDocument();
    expect(screen.getAllByTestId('heritage-biodata-card').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByTestId('master-edit-biodata-btn').length).toBeGreaterThanOrEqual(2);
  }, 15000);

  it('displays complete Karm — Kshatriya Rajput Ekta Sammelan info on Home Feed', async () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/karma/feed']}>
            <Routes>
              <Route path="/karma/feed" element={<KarmaFeedPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    expect(await screen.findByText(/कर्म — क्षत्रिय राजपूत एकता सम्मेलन 2026/)).toBeInTheDocument();
    expect(screen.getByText('विवाह परिचय सम्मेलन एवं निर्देशिका')).toBeInTheDocument();
    expect(screen.getByText('मेधावी छात्र सम्मान समारोह')).toBeInTheDocument();
    expect(screen.getByText('समाज गौरव सम्मान समारोह')).toBeInTheDocument();
  });

  it('validates SAMMELAN_DIRECTORY_2026 Hindi standardization, Not Available fields, pending queue, and completeness helper', () => {
    expect(SAMMELAN_DIRECTORY_2026.length).toBe(97);
    const approved = SAMMELAN_DIRECTORY_2026.filter((s) => s.status === 'approved');
    const pending = SAMMELAN_DIRECTORY_2026.filter((s) => s.status === 'pending');
    expect(approved.length).toBe(74);
    expect(pending.length).toBe(23);

    for (const item of SAMMELAN_DIRECTORY_2026) {
      const m = item.matrimonial!;
      expect(m.candidateName).toMatch(/[\u0900-\u097F]/);
      expect(m.candidateName.startsWith(m.gender === 'groom' ? 'कुंवर ' : 'कुमारी ')).toBe(true);
      expect(m.fatherName).toMatch(/[\u0900-\u097F]/);
      expect(m.dobOrAge).not.toMatch(/बजे|प्रातः|दोपहर|सायं|रात्रि/);
      if (m.photoUrl) {
        expect(m.photoUrl).toMatch(/^directory-photos\/sno-\d{3}\.jpg$/);
      }
      expect(m.contactPhone).not.toMatch(/e\+/i);
    }

    const partialComp = computeBiodataCompleteness({
      ...SAMPLE_ENTRY.matrimonial!,
      dobOrAge: NOT_AVAILABLE_TEXT,
      monthlyIncome: NOT_AVAILABLE_TEXT,
      photoUrl: undefined,
    });
    expect(partialComp.filled).toBe(9);
    expect(partialComp.total).toBe(12);
    expect(partialComp.percent).toBe(75);
    expect(partialComp.missingLabelsHi).toEqual(['जन्म तिथि', 'मासिक आय', 'फ़ोटो']);
    expect(DIRECTORY_CSV_AUDIT_REPORT.length).toBeGreaterThanOrEqual(20);
  });

  it('allows Admin to filter pending records with completeness % while End Users see only approved records', async () => {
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

    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/karma/directory']}>
            <Routes>
              <Route path="/karma/directory" element={<KarmaDirectoryPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    const statusBar = await screen.findByTestId('admin-status-filter-row');
    expect(statusBar).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /लंबित \(23\)/ }));
    expect(screen.getAllByTestId('admin-approve-card-btn').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId('card-completeness-strip').length).toBeGreaterThanOrEqual(1);
  }, 15000);

  it('supports one-click "उपलब्ध नहीं है" fill toggle inside Editor Modal', () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();

    render(
      <MasterBiodataEditorModal
        submission={SAMPLE_ENTRY}
        lang="hi"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByTestId('editor-completeness-box')).toHaveTextContent('11 / 12');
    const quickButtons = screen.getAllByTestId('quick-not-available-btn');
    fireEvent.click(quickButtons[3]); // set DOB to 'उपलब्ध नहीं है'
    expect(screen.getByTestId('editor-completeness-box')).toHaveTextContent('10 / 12');
  });

  it('shows 2-hour verification SLA on Directory Payment Paywall', async () => {
    localStorage.setItem(
      'suryapunj_demo_user',
      JSON.stringify({
        uid: 'end_user_qa',
        email: 'user@example.com',
        displayName: 'End User',
        role: 'user',
        assignedSegments: ['karma'],
        karmaDirectoryPaid: false,
        language: 'hi',
        createdAt: new Date().toISOString(),
        onboardingCompleted: true,
      })
    );

    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/karma/directory']}>
            <Routes>
              <Route path="/karma/directory" element={<KarmaDirectoryPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    expect(await screen.findByTestId('paywall-sla-badge')).toHaveTextContent('2 घंटे के भीतर');
  });

  it('allows no-login /register access with tickable subjects and compulsory matrimonial photo', async () => {
    const origCreateObjectUrl = URL.createObjectURL;
    const origRevokeObjectUrl = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    URL.revokeObjectURL = vi.fn();

    try {
      render(
        <LanguageProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/register']}>
              <Routes>
                <Route path="/register" element={<PublicRegisterPage />} />
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </LanguageProvider>
      );

      expect(screen.getByTestId('skip-login-btn')).toBeInTheDocument();
      expect(screen.getByTestId('subject-option-matrimonial')).toHaveAttribute('aria-checked', 'true');

      fireEvent.click(screen.getByTestId('subject-option-enquiry'));
      expect(screen.getByTestId('subject-option-enquiry')).toHaveAttribute('aria-checked', 'true');

      fireEvent.click(screen.getByTestId('subject-option-matrimonial'));
      const formEl = screen.getByTestId('registration-submit-btn').closest('form')!;
      fireEvent.submit(formEl);

      expect(await screen.findByTestId('photo-required-error')).toBeInTheDocument();
    } finally {
      URL.createObjectURL = origCreateObjectUrl;
      URL.revokeObjectURL = origRevokeObjectUrl;
    }
  });
});
