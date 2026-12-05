import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  createInitialSansthaBundle,
  SANSTHA_SECTION_ORDER,
  VERIFIED_ACTIVITIES,
  VERIFIED_ELDERS,
  VERIFIED_OFFICER_MESSAGES,
  VERIFIED_PRESS_CLIPPINGS,
  VERIFIED_SANKALP_NODES,
  VERIFIED_TIMELINE,
} from '../data/sansthaAboutSeed';
import { LanguageProvider } from '../context/LanguageContext';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

import { EditorModeProvider, useEditorMode } from '../context/EditorModeContext';
import { SansthaAboutView } from '../components/sanstha/SansthaAboutView';

function TestEditorHarness() {
  const { editorMode, setEditorMode, canUseEditorMode, activeBundle, updateDraftSection } =
    useEditorMode();

  return (
    <div>
      <span data-testid="can-edit">{String(canUseEditorMode)}</span>
      <span data-testid="editor-on">{String(editorMode)}</span>
      <button type="button" onClick={() => setEditorMode(true)}>
        Enable Editor
      </button>
      <button
        type="button"
        onClick={() =>
          updateDraftSection('prastavana', (prev) => ({
            ...prev,
            titleHi: 'संपादित प्रस्तावना शीर्षक',
          }))
        }
      >
        Edit Draft
      </button>
      <span data-testid="prastavana-title">{activeBundle.sections.prastavana.titleHi}</span>
      <SansthaAboutView
        onOpenAllPrakalp={() => {}}
        onOpenKarma={() => {}}
        onOpenSegment={() => {}}
      />
    </div>
  );
}

describe('Main Organization Institutional About & Master Admin CMS', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it('provides complete verified Booklet Batch 1 & 2 institutional content with zero auto-published booklet scans', () => {
    const bundle = createInitialSansthaBundle();

    expect(Object.keys(bundle.sections)).toEqual(SANSTHA_SECTION_ORDER);
    expect(bundle.meta.invocationHi).toBe('॥ अवधूत चिंतन गुरुदेव दत्त ॥');
    expect(bundle.meta.regNumber).toBe('03/47/02/11469/09');
    expect(bundle.meta.estDateHi).toBe('20 फरवरी 2009');
    expect(bundle.meta.mottoHi).toBe('सद्कर्म कुरु');

    expect(VERIFIED_ELDERS).toHaveLength(3);
    expect(VERIFIED_SANKALP_NODES).toHaveLength(6);
    expect(VERIFIED_OFFICER_MESSAGES).toHaveLength(4);
    expect(VERIFIED_ACTIVITIES).toHaveLength(12);
    expect(VERIFIED_PRESS_CLIPPINGS.length).toBeGreaterThanOrEqual(6);
    expect(VERIFIED_TIMELINE.length).toBeGreaterThanOrEqual(7);

    // 26-objectives itemized list is explicitly marked [पुष्टि आवश्यक] and never fabricated
    expect(bundle.sections.vision_mission.needsConfirmation).toBe(true);
    expect(bundle.sections.vision_mission.confirmationNote).toContain('[पुष्टि आवश्यक]');

    // No booklet scan images are auto-published in any section
    for (const id of SANSTHA_SECTION_ORDER) {
      expect(bundle.sections[id].media).toEqual([]);
    }
  });

  it('blocks remote draft save, publish, upload, and delete in staging read-only mode', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_DEPLOY_TARGET', 'staging');
    vi.stubEnv('VITE_STAGING_READ_ONLY', 'true');

    const cms = await import('./sansthaCmsService');
    const bundle = createInitialSansthaBundle();
    const actor = { uid: 'master-1', email: 'suryapunj.official@gmail.com' };

    await expect(cms.saveSansthaDraftBundle(bundle, actor)).rejects.toThrow(/STAGING READ-ONLY/);
    await expect(cms.publishSansthaBundle(bundle, actor)).rejects.toThrow(/STAGING READ-ONLY/);

    const fakeFile = new File(['abc'], 'event.jpg', { type: 'image/jpeg' });
    await expect(cms.uploadSansthaMedia(fakeFile, 'hero', actor)).rejects.toThrow(
      /STAGING READ-ONLY/
    );
    await expect(cms.deleteSansthaMedia('sanstha/media/hero/x.jpg', 'hero', actor)).rejects.toThrow(
      /STAGING READ-ONLY/
    );
  });

  it('keeps Editor Mode OFF by default and restricts Editor Mode exclusively to Master Admin', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        uid: 'user-1',
        email: 'member@example.com',
        role: 'user',
        assignedSegments: [],
      },
      realIsMasterAdmin: false,
      isMasterAdmin: false,
    });

    render(
      <LanguageProvider>
        <EditorModeProvider>
          <TestEditorHarness />
        </EditorModeProvider>
      </LanguageProvider>
    );

    expect(screen.getByTestId('can-edit').textContent).toBe('false');
    expect(screen.getByTestId('editor-on').textContent).toBe('false');
    expect(screen.queryByTestId('sanstha-sticky-editor-bar')).toBeNull();

    // Even if someone tries to call setEditorMode(true) as non-master, it remains false
    fireEvent.click(screen.getByText('Enable Editor'));
    expect(screen.getByTestId('editor-on').textContent).toBe('false');
    expect(screen.queryByTestId('sanstha-sticky-editor-bar')).toBeNull();
  });

  it('allows Master Admin to toggle Editor Mode ON and edit draft content without affecting default OFF state', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        uid: 'master-1',
        email: 'suryapunj.official@gmail.com',
        role: 'master_admin',
        assignedSegments: ['all'],
      },
      realIsMasterAdmin: true,
      isMasterAdmin: true,
    });

    render(
      <LanguageProvider>
        <EditorModeProvider>
          <TestEditorHarness />
        </EditorModeProvider>
      </LanguageProvider>
    );

    // Default state is OFF
    expect(screen.getByTestId('can-edit').textContent).toBe('true');
    expect(screen.getByTestId('editor-on').textContent).toBe('false');
    expect(screen.queryByTestId('sanstha-sticky-editor-bar')).toBeNull();

    // Master Admin turns ON Editor Mode
    fireEvent.click(screen.getByText('Enable Editor'));
    expect(screen.getByTestId('editor-on').textContent).toBe('true');
    expect(screen.getByTestId('sanstha-sticky-editor-bar')).toBeTruthy();

    // Edit draft locally
    fireEvent.click(screen.getByText('Edit Draft'));
    expect(screen.getByTestId('prastavana-title').textContent).toBe('संपादित प्रस्तावना शीर्षक');
  });

  it('hides internal booklet page refs, [पुष्टि आवश्यक], and फोटो स्लॉट from public visitors while showing them to Master Admin in Editor Mode', () => {
    mockUseAuth.mockReturnValue({
      user: {
        uid: 'public-user',
        email: 'visitor@example.com',
        role: 'user',
        assignedSegments: [],
      },
      realIsMasterAdmin: false,
      isMasterAdmin: false,
    });

    const { unmount } = render(
      <LanguageProvider>
        <EditorModeProvider>
          <SansthaAboutView
            onOpenKarma={() => {}}
            onOpenSegment={() => {}}
            onOpenAllPrakalp={() => {}}
          />
        </EditorModeProvider>
      </LanguageProvider>
    );

    const publicText = document.body.textContent || '';
    expect(publicText).not.toContain('पुस्तिका पृष्ठ');
    expect(publicText).not.toContain('[पुष्टि आवश्यक]');
    expect(publicText).not.toContain('फोटो स्लॉट');
    unmount();

    // Now render as Master Admin with Editor Mode turned ON
    mockUseAuth.mockReturnValue({
      user: {
        uid: 'master-1',
        email: 'suryapunj.official@gmail.com',
        role: 'master_admin',
        assignedSegments: ['all'],
      },
      realIsMasterAdmin: true,
      isMasterAdmin: true,
    });

    function MasterAdminEditorViewHarness() {
      const { setEditorMode } = useEditorMode();
      return (
        <div>
          <button type="button" onClick={() => setEditorMode(true)}>
            Toggle Editor On
          </button>
          <SansthaAboutView
            onOpenKarma={() => {}}
            onOpenSegment={() => {}}
            onOpenAllPrakalp={() => {}}
          />
        </div>
      );
    }

    render(
      <LanguageProvider>
        <EditorModeProvider>
          <MasterAdminEditorViewHarness />
        </EditorModeProvider>
      </LanguageProvider>
    );

    // Master Admin with Editor Mode OFF also sees clean public view
    expect(document.body.textContent || '').not.toContain('पुस्तिका पृष्ठ');

    // Turn Editor Mode ON -> internal references become visible
    fireEvent.click(screen.getByText('Toggle Editor On'));
    const adminText = document.body.textContent || '';
    expect(adminText).toContain('पुस्तिका पृष्ठ');
    expect(adminText).toContain('[पुष्टि आवश्यक]');
    expect(adminText).toContain('फोटो स्लॉट');
  });
});
