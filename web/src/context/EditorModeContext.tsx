import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialSansthaBundle } from '../data/sansthaAboutSeed';
import {
  loadDraftSansthaBundle,
  loadPublishedSansthaBundle,
  publishSansthaBundle,
  saveSansthaDraftBundle,
} from '../lib/sansthaCmsService';
import type {
  SansthaDocumentBundle,
  SansthaSectionId,
  SansthaSectionRecord,
} from '../types/sansthaCms';
import { useAuth } from './AuthContext';

interface EditorModeContextValue {
  canUseEditorMode: boolean;
  editorMode: boolean;
  setEditorMode: (enabled: boolean) => void;
  previewMode: boolean;
  setPreviewMode: (enabled: boolean) => void;
  publishedBundle: SansthaDocumentBundle;
  draftBundle: SansthaDocumentBundle;
  activeBundle: SansthaDocumentBundle;
  hasDirtyChanges: boolean;
  isLoading: boolean;
  isSaving: boolean;
  isPublishing: boolean;
  statusMessage: string | null;
  errorMessage: string | null;
  clearFeedback: () => void;
  updateDraftSection: (
    sectionId: SansthaSectionId,
    updater: (prev: SansthaSectionRecord) => SansthaSectionRecord
  ) => void;
  saveDraft: (summary?: string, sectionId?: SansthaSectionId) => Promise<boolean>;
  publishDraft: (summary?: string) => Promise<boolean>;
  discardDraftChanges: () => void;
  reloadBundles: () => Promise<void>;
}

const EditorModeContext = createContext<EditorModeContextValue | null>(null);

export function EditorModeProvider({ children }: { children: React.ReactNode }) {
  const { user, realIsMasterAdmin, isMasterAdmin } = useAuth();
  const canUseEditorMode = Boolean(user && realIsMasterAdmin && isMasterAdmin);

  const [editorMode, setEditorModeState] = useState(false);
  const [previewMode, setPreviewModeState] = useState(false);
  const [publishedBundle, setPublishedBundle] = useState<SansthaDocumentBundle>(() =>
    createInitialSansthaBundle()
  );
  const [draftBundle, setDraftBundle] = useState<SansthaDocumentBundle>(() =>
    createInitialSansthaBundle()
  );
  const [hasDirtyChanges, setHasDirtyChanges] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reloadBundles = useCallback(async () => {
    setIsLoading(true);
    try {
      const pub = await loadPublishedSansthaBundle();
      setPublishedBundle(pub);
      if (canUseEditorMode) {
        const drf = await loadDraftSansthaBundle();
        setDraftBundle(drf);
        setHasDirtyChanges(Boolean(drf.meta.hasUnpublishedChanges));
      } else {
        setDraftBundle(pub);
        setHasDirtyChanges(false);
      }
    } finally {
      setIsLoading(false);
    }
  }, [canUseEditorMode]);

  useEffect(() => {
    void reloadBundles();
  }, [reloadBundles]);

  // Strict security invariant: reset Editor Mode immediately if Master Admin privileges are lost
  useEffect(() => {
    if (!canUseEditorMode) {
      setEditorModeState(false);
      setPreviewModeState(false);
    }
  }, [canUseEditorMode]);

  const setEditorMode = useCallback(
    (enabled: boolean) => {
      if (!canUseEditorMode) {
        setEditorModeState(false);
        setPreviewModeState(false);
        return;
      }
      setEditorModeState(enabled);
      if (!enabled) {
        setPreviewModeState(false);
      }
      setStatusMessage(null);
      setErrorMessage(null);
    },
    [canUseEditorMode]
  );

  const setPreviewMode = useCallback(
    (enabled: boolean) => {
      if (!canUseEditorMode) return;
      setPreviewModeState(enabled);
    },
    [canUseEditorMode]
  );

  const clearFeedback = useCallback(() => {
    setStatusMessage(null);
    setErrorMessage(null);
  }, []);

  const updateDraftSection = useCallback(
    (sectionId: SansthaSectionId, updater: (prev: SansthaSectionRecord) => SansthaSectionRecord) => {
      if (!canUseEditorMode) return;
      setDraftBundle((prev) => ({
        ...prev,
        meta: { ...prev.meta, hasUnpublishedChanges: true },
        sections: {
          ...prev.sections,
          [sectionId]: updater(prev.sections[sectionId]),
        },
      }));
      setHasDirtyChanges(true);
      setStatusMessage('ड्राफ्ट में स्थानीय बदलाव जोड़े गए — सुरक्षित करने हेतु Save Draft या Publish करें।');
      setErrorMessage(null);
    },
    [canUseEditorMode]
  );

  const saveDraft = useCallback(
    async (summary?: string, sectionId?: SansthaSectionId): Promise<boolean> => {
      if (!canUseEditorMode || !user) return false;
      setIsSaving(true);
      setErrorMessage(null);
      try {
        const saved = await saveSansthaDraftBundle(
          draftBundle,
          { uid: user.uid, email: user.email },
          summary,
          sectionId
        );
        setDraftBundle(saved);
        setHasDirtyChanges(true);
        setStatusMessage('ड्राफ्ट सफलतापूर्वक सहेजा गया। (पब्लिक वेबसाइट अभी अपरिवर्तित है)');
        return true;
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'ड्राफ्ट सहेजने में त्रुटि हुई।');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [canUseEditorMode, draftBundle, user]
  );

  const publishDraft = useCallback(
    async (summary?: string): Promise<boolean> => {
      if (!canUseEditorMode || !user) return false;
      setIsPublishing(true);
      setErrorMessage(null);
      try {
        const published = await publishSansthaBundle(
          draftBundle,
          { uid: user.uid, email: user.email },
          summary
        );
        setPublishedBundle(published);
        setDraftBundle(published);
        setHasDirtyChanges(false);
        setPreviewModeState(false);
        setStatusMessage(`बदलाव सफलतापूर्वक लाइव (Published v${published.meta.version}) किए गए।`);
        return true;
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'प्रकाशित करने में त्रुटि हुई।');
        return false;
      } finally {
        setIsPublishing(false);
      }
    },
    [canUseEditorMode, draftBundle, user]
  );

  const discardDraftChanges = useCallback(() => {
    setDraftBundle(publishedBundle);
    setHasDirtyChanges(false);
    setPreviewModeState(false);
    setErrorMessage(null);
    setStatusMessage('अप्रकाशित बदलाव रद्द किए गए।');
  }, [publishedBundle]);

  const activeBundle = useMemo(() => {
    if (canUseEditorMode && (editorMode || previewMode)) {
      return draftBundle;
    }
    return publishedBundle;
  }, [canUseEditorMode, editorMode, previewMode, draftBundle, publishedBundle]);

  const value = useMemo<EditorModeContextValue>(
    () => ({
      canUseEditorMode,
      editorMode,
      setEditorMode,
      previewMode,
      setPreviewMode,
      publishedBundle,
      draftBundle,
      activeBundle,
      hasDirtyChanges,
      isLoading,
      isSaving,
      isPublishing,
      statusMessage,
      errorMessage,
      clearFeedback,
      updateDraftSection,
      saveDraft,
      publishDraft,
      discardDraftChanges,
      reloadBundles,
    }),
    [
      canUseEditorMode,
      editorMode,
      setEditorMode,
      previewMode,
      setPreviewMode,
      publishedBundle,
      draftBundle,
      activeBundle,
      hasDirtyChanges,
      isLoading,
      isSaving,
      isPublishing,
      statusMessage,
      errorMessage,
      clearFeedback,
      updateDraftSection,
      saveDraft,
      publishDraft,
      discardDraftChanges,
      reloadBundles,
    ]
  );

  return <EditorModeContext.Provider value={value}>{children}</EditorModeContext.Provider>;
}

const FALLBACK_SEED_BUNDLE = createInitialSansthaBundle();

const FALLBACK_EDITOR_CONTEXT: EditorModeContextValue = {
  canUseEditorMode: false,
  editorMode: false,
  setEditorMode: () => {},
  previewMode: false,
  setPreviewMode: () => {},
  publishedBundle: FALLBACK_SEED_BUNDLE,
  draftBundle: FALLBACK_SEED_BUNDLE,
  activeBundle: FALLBACK_SEED_BUNDLE,
  hasDirtyChanges: false,
  isLoading: false,
  isSaving: false,
  isPublishing: false,
  statusMessage: null,
  errorMessage: null,
  clearFeedback: () => {},
  updateDraftSection: () => {},
  saveDraft: async () => false,
  publishDraft: async () => false,
  discardDraftChanges: () => {},
  reloadBundles: async () => {},
};

export function useEditorMode(): EditorModeContextValue {
  const ctx = useContext(EditorModeContext);
  return ctx ?? FALLBACK_EDITOR_CONTEXT;
}
