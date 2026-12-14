import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crop,
  HeartHandshake,
  ImagePlus,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import { PhotoCropModal } from './PhotoCropModal';
import {
  buildMarriedAdminNote,
  computeBiodataCompleteness,
  isFieldMissingValue,
  NOT_AVAILABLE_TEXT,
  parseMarriedAdminNote,
  stripLegacySheetSerialAbout,
} from '../lib/biodataCompleteness';
import { extractProfileStateDistrict } from '../lib/locationMatcher';
import {
  PROFILE_UPDATE_MAX_PHOTOS,
  buildProfileUpdateShareUrl,
  computeFieldChangesSummary,
  computeRemainingOpens,
  copyTextToClipboard,
  extractInitialProfilePhotos,
  generateUpdateToken,
  isUpdateLinkExpired,
  mergeUpdatedPhotosWithPrimary,
} from '../lib/profileUpdateLinks';
import {
  approveProfileUpdateLinkByAdmin,
  fileToUploadUrl,
  getOrCreateActiveProfileUpdateLink,
  getProfileUpdateLinkStatusForSubmission,
  updateMatrimonialEntryByAdmin,
} from '../lib/storeService';
import type {
  KarmaProfileUpdateLink,
  KarmaSubmission,
  Language,
  MatrimonialDetails,
  ModerationStatus,
} from '../types/models';

export interface MasterBiodataEditorModalProps {
  submission: KarmaSubmission | null;
  pendingUpdateLink?: KarmaProfileUpdateLink | null;
  existingActiveLink?: KarmaProfileUpdateLink | null;
  lang: Language;
  canDelete?: boolean;
  onClose: () => void;
  onSaved: (updatedSubmission?: KarmaSubmission) => Promise<void> | void;
  onLinkUpdated?: (link: KarmaProfileUpdateLink) => void;
  onDelete?: (submission: KarmaSubmission) => void;
}

type EditableTextKey =
  | 'candidateName'
  | 'fatherName'
  | 'motherName'
  | 'dobOrAge'
  | 'height'
  | 'complexion'
  | 'gotraOrKul'
  | 'mamaGotra'
  | 'education'
  | 'occupation'
  | 'monthlyIncome'
  | 'contactPhone'
  | 'cityState';

function EditableFieldWithNotAvailable({
  label,
  value,
  placeholder,
  required,
  inputMode,
  inputType = 'text',
  showDatePicker = false,
  lang,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  required?: boolean;
  inputMode?: 'text' | 'tel' | 'numeric';
  inputType?: 'text' | 'tel';
  showDatePicker?: boolean;
  lang: Language;
  onChange: (nextVal: string) => void;
}) {
  const isNotAvail = value.trim() === NOT_AVAILABLE_TEXT;
  const dateInputRef = useRef<HTMLInputElement>(null);

  const handleDatePicked = (isoDate: string) => {
    if (!isoDate) return;
    const [yyyy, mm, dd] = isoDate.split('-');
    if (yyyy && mm && dd) {
      onChange(`${dd}/${mm}/${yyyy}`);
    }
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="text-xs font-extrabold text-slate-700">{label}</label>
        <button
          type="button"
          data-testid="quick-not-available-btn"
          onClick={() => onChange(NOT_AVAILABLE_TEXT)}
          className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-bold transition ${
            isNotAvail
              ? 'border-amber-600 bg-amber-600 text-white'
              : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
          }`}
        >
          {lang === 'hi' ? NOT_AVAILABLE_TEXT : 'Not Available'}
        </button>
      </div>
      <div className="relative flex items-center gap-1.5">
        <input
          type={inputType}
          inputMode={inputMode}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 ${
            isNotAvail
              ? 'border-amber-300 bg-amber-50/40 font-semibold text-amber-900'
              : 'border-slate-300 bg-white text-slate-900'
          }`}
        />
        {showDatePicker && (
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label={lang === 'hi' ? 'कैलेंडर खोलें' : 'Open Calendar'}
              onClick={() => {
                const el = dateInputRef.current;
                if (!el) return;
                if (typeof el.showPicker === 'function') el.showPicker();
                else el.click();
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-amber-50 text-[#0b2c5d] transition hover:bg-amber-100"
            >
              <Calendar className="h-4 w-4" />
            </button>
            <input
              ref={dateInputRef}
              type="date"
              min="1970-01-01"
              max="2015-12-31"
              onChange={(e) => handleDatePicked(e.target.value)}
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
              tabIndex={-1}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function MasterBiodataEditorForm({
  submission,
  initialDetails,
  pendingUpdateLink,
  existingActiveLink,
  lang,
  canDelete,
  onClose,
  onSaved,
  onLinkUpdated,
  onDelete,
}: {
  submission: KarmaSubmission;
  initialDetails: MatrimonialDetails;
  pendingUpdateLink?: KarmaProfileUpdateLink | null;
  existingActiveLink?: KarmaProfileUpdateLink | null;
  lang: Language;
  canDelete?: boolean;
  onClose: () => void;
  onSaved: (updatedSubmission?: KarmaSubmission) => Promise<void> | void;
  onLinkUpdated?: (link: KarmaProfileUpdateLink) => void;
  onDelete?: (submission: KarmaSubmission) => void;
}) {
  const { user } = useAuth();
  const [form, setForm] = useState<MatrimonialDetails>(() => ({
    ...initialDetails,
    about: stripLegacySheetSerialAbout(initialDetails.about) || '',
  }));
  const initialMarriedMeta = parseMarriedAdminNote(submission.adminNote);
  const [isMarriedMarked, setIsMarriedMarked] = useState<boolean>(
    submission.status === 'rejected' && initialMarriedMeta.isMarried
  );
  const [marriedRemark, setMarriedRemark] = useState<string>(initialMarriedMeta.remark || '');
  const [phone1, setPhone1] = useState<string>(() => {
    const parts = (initialDetails.contactPhone || '')
      .split(/[,/]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts[0] || '';
  });
  const [phone2, setPhone2] = useState<string>(() => {
    const parts = (initialDetails.contactPhone || '')
      .split(/[,/|\n;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts[1] || '';
  });
  const [status, setStatus] = useState<ModerationStatus>(submission.status);
  const [adminNote, setAdminNote] = useState<string>(submission.adminNote || '');
  const origPhotoStorageKey = `suryapunj_orig_photo_${submission.id}`;
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(initialDetails.photoUrl);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(() =>
    extractInitialProfilePhotos(initialDetails)
  );
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState<string | undefined>(() => {
    try {
      const savedOrig = localStorage.getItem(`suryapunj_orig_photo_${submission.id}`);
      if (savedOrig && !isFieldMissingValue(savedOrig)) return savedOrig;
    } catch {
      // ignore storage errors
    }
    return initialDetails.photoUrl;
  });
  const [cropOpen, setCropOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [copyingLink, setCopyingLink] = useState(false);
  const [activeLink, setActiveLink] = useState<KarmaProfileUpdateLink | null>(() =>
    existingActiveLink && existingActiveLink.status === 'active' && !isUpdateLinkExpired(existingActiveLink)
      ? existingActiveLink
      : null
  );
  const [latestLink, setLatestLink] = useState<KarmaProfileUpdateLink | null>(null);
  const [loadingLinkState, setLoadingLinkState] = useState(true);
  const [copiedFlash, setCopiedFlash] = useState(false);
  const onLinkUpdatedRef = useRef(onLinkUpdated);
  onLinkUpdatedRef.current = onLinkUpdated;

  useEffect(() => {
    let active = true;
    void getProfileUpdateLinkStatusForSubmission(submission.id)
      .then((res) => {
        if (!active) return;
        setActiveLink(res.activeLink);
        setLatestLink(res.latestLink);
        if (res.activeLink) {
          onLinkUpdatedRef.current?.(res.activeLink);
        }
      })
      .finally(() => {
        if (active) setLoadingLinkState(false);
      });
    return () => {
      active = false;
    };
  }, [submission.id]);

  const mergedContactPhone =
    phone1.trim() === NOT_AVAILABLE_TEXT
      ? NOT_AVAILABLE_TEXT
      : [phone1.trim(), phone2.trim()].filter(Boolean).join(', ');

  const completeness = computeBiodataCompleteness({
    ...form,
    contactPhone: mergedContactPhone,
    photoUrl: previewUrl,
  });

  const activeShareUrl = activeLink ? buildProfileUpdateShareUrl(activeLink.token) : null;

  const handleLinkButtonClick = async () => {
    if (!user) return;
    setError(null);

    // If an active unexpired link already exists, copy ONLY that exact link (never regenerate!)
    if (activeLink && activeLink.status === 'active' && !isUpdateLinkExpired(activeLink)) {
      const sameUrl = buildProfileUpdateShareUrl(activeLink.token);
      copyTextToClipboard(sameUrl);
      setCopiedFlash(true);
      setTimeout(() => setCopiedFlash(false), 2400);
      return;
    }

    // No active link exists (or previous expired 2/2 / submitted) -> generate ONE new persistent active link
    setCopyingLink(true);
    const preToken = generateUpdateToken(24);
    const preUrl = buildProfileUpdateShareUrl(preToken);
    copyTextToClipboard(preUrl);
    try {
      const result = await getOrCreateActiveProfileUpdateLink(
        submission,
        {
          uid: user.uid,
          displayName: user.displayName,
        },
        preToken
      );
      const finalUrl = buildProfileUpdateShareUrl(result.link.token);
      if (finalUrl !== preUrl) {
        copyTextToClipboard(finalUrl);
      }
      setActiveLink(result.link);
      setLatestLink(result.link);
      onLinkUpdated?.(result.link);
      setCopiedFlash(true);
      setTimeout(() => setCopiedFlash(false), 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate link');
    } finally {
      setCopyingLink(false);
    }
  };

  const setField = (key: EditableTextKey, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleFileChange = (file: File | null) => {
    setPhotoFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        setOriginalPhotoUrl(dataUrl);
        setPreviewUrl(dataUrl);
        try {
          if (dataUrl.length < 1_500_000) {
            localStorage.setItem(origPhotoStorageKey, dataUrl);
          }
        } catch {
          // ignore storage quota errors
        }
        setCropOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveWithStatus = async (targetStatus: ModerationStatus, overrideNote?: string) => {
    setSaving(true);
    setError(null);
    try {
      let nextPhotoUrl = previewUrl;
      if (photoFile) {
        nextPhotoUrl = await fileToUploadUrl(
          photoFile,
          `karma/feed/directory/${submission.id}_${Date.now()}_${photoFile.name}`
        );
      }
      const combinedPhotos = mergeUpdatedPhotosWithPrimary(
        [nextPhotoUrl || '', ...galleryUrls.filter((g) => g !== previewUrl)],
        0
      );
      const parsedLoc = extractProfileStateDistrict(form);
      const updatedMatrimonial: MatrimonialDetails = {
        ...form,
        state: form.state || parsedLoc.stateHi || undefined,
        district: form.district || parsedLoc.district || undefined,
        contactPhone: mergedContactPhone,
        photoUrl: combinedPhotos.primaryPhotoUrl || nextPhotoUrl || undefined,
        galleryUrls: combinedPhotos.galleryUrls.length > 0 ? combinedPhotos.galleryUrls : undefined,
      };
      const trimmedNote =
        overrideNote !== undefined
          ? overrideNote
          : isMarriedMarked && targetStatus === 'rejected'
            ? buildMarriedAdminNote(user?.email, marriedRemark)
            : adminNote.trim();
      if (pendingUpdateLink) {
        await approveProfileUpdateLinkByAdmin({
          link: pendingUpdateLink,
          finalMatrimonial: updatedMatrimonial,
          targetStatus,
          adminNote: trimmedNote,
          reviewerEmail: user?.email,
        });
      } else {
        await updateMatrimonialEntryByAdmin(
          submission.id,
          updatedMatrimonial,
          targetStatus,
          trimmedNote
        );
      }
      await onSaved({
        ...submission,
        status: targetStatus,
        adminNote: trimmedNote,
        matrimonial: updatedMatrimonial,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await saveWithStatus(status);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 border-amber-400 bg-white shadow-2xl"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-amber-200 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3.5 text-white">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Admin & Master Admin • {submission.refCode}
          </span>
          <h2 id="master-biodata-editor-title" className="text-sm font-extrabold sm:text-base">
            {lang === 'hi'
              ? 'बायोडाटा संपादन, फ़ोटो अपलोड व अप्रूवल'
              : 'Edit Biodata, Photo & Approval'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
        {pendingUpdateLink && (() => {
          const diffs = computeFieldChangesSummary(
            pendingUpdateLink.candidateSnapshot,
            initialDetails
          );
          return (
            <div
              data-testid="admin-pending-link-review-banner"
              className="space-y-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50/80 p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-950">
                  <Sparkles className="h-4 w-4 text-emerald-700" />
                  {lang === 'hi'
                    ? 'कैंडिडेट द्वारा व्यक्तिगत लिंक से भेजा गया पेंडिंग अपडेट'
                    : 'Candidate Submitted Update (Cross-Check Before Publishing)'}
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                  {diffs.length} {lang === 'hi' ? 'बदलाव चिह्नित' : 'changes detected'}
                </span>
              </div>
              {pendingUpdateLink.changeNote && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                  <span className="font-black">
                    {lang === 'hi' ? 'कैंडिडेट का बदलाव नोट: ' : 'Candidate Note: '}
                  </span>
                  <span>{pendingUpdateLink.changeNote}</span>
                </div>
              )}
              {diffs.length > 0 && (
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {diffs.map((d) => (
                    <div
                      key={d.key}
                      className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="font-black text-[#0b2c5d]">
                        {lang === 'hi' ? d.labelHi : d.labelEn}
                      </div>
                      <div className="truncate text-slate-500 line-through">
                        {d.key === 'photoUrl' ? '(Previous photo)' : d.before}
                      </div>
                      <div className="truncate font-bold text-emerald-800">
                        → {d.key === 'photoUrl' ? '(New primary photo)' : d.after}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Live Completeness Ratio Bar */}
        <div
          data-testid="editor-completeness-box"
          className="rounded-2xl border border-amber-300 bg-[#fdf8eb] p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#0b2c5d]">
              {lang === 'hi'
                ? `प्रोफ़ाइल पूर्णता अनुपात: ${completeness.filled} / ${completeness.total} फ़ील्ड`
                : `Profile Completeness: ${completeness.filled} / ${completeness.total} fields`}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
                completeness.isComplete
                  ? 'bg-emerald-700 text-white'
                  : 'bg-amber-500 text-amber-950'
              }`}
            >
              {completeness.percent}% {lang === 'hi' ? 'पूर्ण' : 'Complete'}
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-amber-200/70">
            <div
              className={`h-full transition-all duration-300 ${
                completeness.isComplete ? 'bg-emerald-600' : 'bg-[#0b2c5d]'
              }`}
              style={{ width: `${completeness.percent}%` }}
            />
          </div>
          {completeness.missingLabelsHi.length > 0 ? (
            <p className="mt-2 text-[11px] font-bold text-amber-900">
              {lang === 'hi' ? 'लंबित / अपूर्ण जानकारी: ' : 'Pending / Missing: '}
              <span className="font-semibold text-red-800">
                {(lang === 'hi' ? completeness.missingLabelsHi : completeness.missingLabelsEn).join(', ')}
              </span>
            </p>
          ) : (
            <p className="mt-2 text-[11px] font-bold text-emerald-800">
              {lang === 'hi'
                ? 'सभी 12 मुख्य फ़ील्ड 100% पूर्ण हैं — लाइव करने हेतु तैयार!'
                : 'All 12 core fields are 100% filled — ready to publish!'}
            </p>
          )}
        </div>

        {error && (
          <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
            <div>{error}</div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(
                  JSON.stringify(
                    {
                      refCode: submission.refCode,
                      status,
                      adminNote,
                      ...form,
                      contactPhone: mergedContactPhone,
                    },
                    null,
                    2
                  )
                );
                setCopiedBackup(true);
                setTimeout(() => setCopiedBackup(false), 2500);
              }}
              className="inline-flex items-center rounded-xl border border-red-300 bg-white px-3 py-1.5 text-[11px] font-extrabold text-red-800 hover:bg-red-100"
            >
              {copiedBackup
                ? lang === 'hi'
                  ? 'बैकअप कॉपी हो गया!'
                  : 'Backup Copied!'
                : lang === 'hi'
                  ? 'बायोडाटा बैकअप कॉपी करें'
                  : 'Copy Biodata Backup'}
            </button>
          </div>
        )}

        {/* 4:5 Portrait Upload & WhatsApp Outreach */}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50/40 p-4 sm:flex-row">
          <div className="aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-400 bg-white shadow-sm">
            {previewUrl && !isFieldMissingValue(previewUrl) ? (
              <img
                src={resolveDirectoryPhotoUrl(previewUrl)}
                alt={form.candidateName}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-amber-900">
                <Upload className="h-5 w-5" />
                <span className="mt-1 text-[10px] font-extrabold">{NOT_AVAILABLE_TEXT}</span>
              </div>
            )}
          </div>

          <div className="min-w-0 w-full flex-1 space-y-2 text-center sm:text-left">
            <p className="text-xs font-extrabold text-slate-900">
              {lang === 'hi' ? 'प्रोफ़ाइल फ़ोटो (4:5 पोर्ट्रेट)' : 'Portrait Photo (4:5)'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b2c5d] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#133c7a]">
                <Upload className="h-3.5 w-3.5" />
                <span>{photoFile ? photoFile.name : lang === 'hi' ? 'फ़ोटो चुनें / बदलें' : 'Choose Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                />
              </label>
              {previewUrl && !isFieldMissingValue(previewUrl) && (
                <>
                  <button
                    type="button"
                    onClick={() => setCropOpen(true)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                  >
                    <Crop className="h-3.5 w-3.5 text-amber-700" />
                    <span>{lang === 'hi' ? 'फ़ोटो क्रॉप / बैलेंस करें' : 'Crop / Balance'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      setPreviewUrl(undefined);
                      setOriginalPhotoUrl(undefined);
                      try {
                        localStorage.removeItem(origPhotoStorageKey);
                      } catch {
                        // ignore
                      }
                    }}
                    className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{lang === 'hi' ? 'फ़ोटो हटाएँ' : 'Clear Photo'}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                data-testid="modal-copy-update-link-btn"
                disabled={copyingLink || loadingLinkState}
                onClick={() => void handleLinkButtonClick()}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold shadow-2xs transition disabled:opacity-50 ${
                  copiedFlash
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : activeLink
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 hover:bg-emerald-100'
                      : 'border-amber-400 bg-white text-[#0b2c5d] hover:bg-amber-100'
                }`}
              >
                {copiedFlash ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-amber-700" />
                )}
                <span>
                  {copyingLink
                    ? lang === 'hi'
                      ? 'लिंक बन रहा है...'
                      : 'Generating...'
                    : loadingLinkState
                      ? lang === 'hi'
                        ? 'लिंक जांच रहा है...'
                        : 'Checking link...'
                      : copiedFlash
                        ? lang === 'hi'
                          ? 'लिंक कॉपी हो गई!'
                          : 'Link Copied!'
                        : activeLink
                          ? lang === 'hi'
                            ? 'मौजूदा लिंक कॉपी करें'
                            : 'Copy Active Link'
                          : lang === 'hi'
                            ? 'नई अपडेट लिंक जनरेट करें'
                            : 'Generate Update Link'}
                </span>
              </button>
            </div>
            {activeShareUrl && activeLink && (
              <div
                data-testid="modal-generated-link-box"
                className="space-y-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-left text-[11px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-black text-emerald-950">
                    {copiedFlash
                      ? lang === 'hi'
                        ? '✓ यही सक्रिय लिंक क्लिपबोर्ड पर कॉपी हो गई (कहीं भी पेस्ट करें):'
                        : '✓ Active link copied to clipboard:'
                      : lang === 'hi'
                        ? 'सक्रिय अपडेट लिंक (जब तक एक्सपायर न हो, यही लिंक रहेगी):'
                        : 'Active Update Link (persists until used/expired):'}
                  </p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-emerald-900 ring-1 ring-emerald-300">
                    {lang === 'hi'
                      ? `${activeLink.openCount}/${activeLink.maxOpens} बार खुली • ${computeRemainingOpens(activeLink)} शेष`
                      : `${activeLink.openCount}/${activeLink.maxOpens} opens • ${computeRemainingOpens(activeLink)} left`}
                  </span>
                </div>
                <a
                  href={activeShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block max-w-full break-all font-bold text-[#0b2c5d] underline"
                >
                  {activeShareUrl}
                </a>
              </div>
            )}
            {!loadingLinkState && !activeLink && latestLink && (
              <p className="text-[11px] font-bold text-amber-900">
                {lang === 'hi'
                  ? `पिछली लिंक उपयोग / एक्सपायर हो चुकी है (${latestLink.openCount}/${latestLink.maxOpens}) — अब "नई अपडेट लिंक जनरेट करें" पर क्लिक कर नई लिंक बना सकते हैं।`
                  : `Previous link expired/submitted (${latestLink.openCount}/${latestLink.maxOpens}) — click above to generate a new link.`}
              </p>
            )}
          </div>
        </div>

        {/* 3-Photo Multi-Gallery Strip for Admin Review & Primary Switching */}
        <div className="rounded-2xl border border-amber-200 bg-white p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#0b2c5d]">
              {lang === 'hi'
                ? `कैंडिडेट फ़ोटो गैलरी (${galleryUrls.length}/${PROFILE_UPDATE_MAX_PHOTOS}) — किसी को भी प्राइमरी चुनें`
                : `Candidate Photo Gallery (${galleryUrls.length}/${PROFILE_UPDATE_MAX_PHOTOS})`}
            </span>
            {galleryUrls.length < PROFILE_UPDATE_MAX_PHOTOS && (
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-100">
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{lang === 'hi' ? 'गैलरी फ़ोटो जोड़ें' : 'Add Gallery Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const uploaded = await fileToUploadUrl(
                      file,
                      `karma/feed/directory/${submission.id}_g_${Date.now()}_${file.name}`
                    );
                    setGalleryUrls((prev) => {
                      const next = mergeUpdatedPhotosWithPrimary([...prev, uploaded], 0).galleryUrls;
                      if (!previewUrl) setPreviewUrl(next[0]);
                      return next;
                    });
                  }}
                />
              </label>
            )}
          </div>
          {galleryUrls.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5 sm:max-w-md">
              {galleryUrls.map((gUrl, idx) => {
                const isCurrPrimary = (previewUrl && previewUrl === gUrl) || (!previewUrl && idx === 0);
                return (
                  <div
                    key={`${idx}-${gUrl.slice(0, 24)}`}
                    className={`overflow-hidden rounded-xl border-2 ${
                      isCurrPrimary ? 'border-amber-500 ring-1 ring-amber-400' : 'border-slate-200'
                    }`}
                  >
                    <div
                      onClick={() => {
                        setPhotoFile(null);
                        setPreviewUrl(gUrl);
                        setOriginalPhotoUrl(gUrl);
                      }}
                      className="relative aspect-[4/5] w-full cursor-pointer bg-slate-100"
                    >
                      <img
                        src={resolveDirectoryPhotoUrl(gUrl)}
                        alt={`Gallery ${idx + 1}`}
                        className="h-full w-full object-cover object-top"
                      />
                      {isCurrPrimary && (
                        <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          {lang === 'hi' ? 'मुख्य' : 'Main'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1 bg-white p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoFile(null);
                          setPreviewUrl(gUrl);
                          setOriginalPhotoUrl(gUrl);
                        }}
                        className="min-h-10 flex-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-[#0b2c5d] hover:bg-amber-100"
                      >
                        {lang === 'hi' ? 'प्राइमरी चुनें' : 'Set Main'}
                      </button>
                      <button
                        type="button"
                        aria-label={lang === 'hi' ? 'गैलरी फ़ोटो हटाएं' : 'Remove gallery photo'}
                        onClick={() => {
                          setGalleryUrls((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="inline-flex min-h-10 min-w-9 items-center justify-center rounded-lg px-1.5 text-sm font-bold text-red-700 hover:bg-red-50"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Category (Yuvak/Yuvati), Serial No & Approval Status */}
        <div className="grid gap-4 rounded-2xl border border-amber-200 bg-amber-50/30 p-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              {lang === 'hi' ? 'युवक / युवती श्रेणी *' : 'Category (Yuvak / Yuvati) *'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, gender: 'groom' })}
                className={`h-11 rounded-xl border text-xs font-black transition ${
                  form.gender === 'groom'
                    ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white shadow-xs'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-sky-50'
                }`}
              >
                {lang === 'hi' ? 'युवक' : 'Male (Yuvak)'}
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, gender: 'bride' })}
                className={`h-11 rounded-xl border text-xs font-black transition ${
                  form.gender === 'bride'
                    ? 'border-rose-700 bg-rose-700 text-white shadow-xs'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-rose-50'
                }`}
              >
                {lang === 'hi' ? 'युवती' : 'Female (Yuvati)'}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              {lang === 'hi' ? 'क्रमांक (Serial No.)' : 'Serial No.'}
            </label>
            <input
              value={form.serialNo || ''}
              onChange={(e) => setForm({ ...form, serialNo: e.target.value })}
              placeholder="01"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              {lang === 'hi' ? 'अप्रूवल स्थिति' : 'Approval Status'}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ModerationStatus)}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="approved">{lang === 'hi' ? 'स्वीकृत (Approved)' : 'Approved'}</option>
              <option value="pending">{lang === 'hi' ? 'लंबित (Pending)' : 'Pending'}</option>
              <option value="rejected">{lang === 'hi' ? 'अस्वीकृत (Rejected)' : 'Rejected'}</option>
            </select>
          </div>
        </div>

        {/* Editable Fields matching Registration Form */}
        <div className="grid gap-4 sm:grid-cols-2">

          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
            value={form.candidateName}
            required
            lang={lang}
            onChange={(v) => setField('candidateName', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'पिता का नाम *' : "Father's Name *"}
            value={form.fatherName}
            required
            lang={lang}
            onChange={(v) => setField('fatherName', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'माता का नाम' : "Mother's Name"}
            value={form.motherName}
            lang={lang}
            onChange={(v) => setField('motherName', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'जन्म तिथि *' : 'DOB / Age *'}
            value={form.dobOrAge}
            required
            showDatePicker
            lang={lang}
            onChange={(v) => setField('dobOrAge', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'कद (ऊंचाई)' : 'Height'}
            value={form.height}
            lang={lang}
            onChange={(v) => setField('height', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'रंग (Complexion)' : 'Complexion'}
            value={form.complexion || ''}
            lang={lang}
            onChange={(v) => setField('complexion', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'गोत्र *' : 'Gotra *'}
            value={form.gotraOrKul}
            required
            lang={lang}
            onChange={(v) => setField('gotraOrKul', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'मामा का गोत्र' : 'Mama Gotra'}
            value={form.mamaGotra || ''}
            lang={lang}
            onChange={(v) => setField('mamaGotra', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'शिक्षा *' : 'Education *'}
            value={form.education}
            required
            lang={lang}
            onChange={(v) => setField('education', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'व्यवसाय *' : 'Occupation *'}
            value={form.occupation}
            required
            lang={lang}
            onChange={(v) => setField('occupation', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'मासिक आय' : 'Monthly Income'}
            value={form.monthlyIncome || ''}
            lang={lang}
            onChange={(v) => setField('monthlyIncome', v)}
          />
          <EditableFieldWithNotAvailable
            label={lang === 'hi' ? 'अभिभावक नं. 1 *' : 'Guardian Phone 1 *'}
            value={phone1}
            required
            inputType="tel"
            inputMode="tel"
            placeholder={lang === 'hi' ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile'}
            lang={lang}
            onChange={setPhone1}
          />
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-extrabold text-slate-700">
                {lang === 'hi' ? 'अभिभावक नं. 2 (वैकल्पिक)' : 'Guardian Phone 2 (Optional)'}
              </label>
            </div>
            <input
              type="tel"
              inputMode="tel"
              value={phone2}
              onChange={(e) => setPhone2(e.target.value)}
              placeholder={lang === 'hi' ? 'दूसरा मोबाइल नंबर (यदि हो)' : 'Alternate phone'}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>

        <EditableFieldWithNotAvailable
          label={lang === 'hi' ? 'घर का पता *' : 'Full Home Address *'}
          value={form.cityState}
          required
          lang={lang}
          onChange={(v) => setField('cityState', v)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              {lang === 'hi' ? 'परिवार व अतिरिक्त जानकारी' : 'Family & Additional Info'}
            </label>
            <textarea
              rows={2}
              value={form.about || ''}
              onChange={(e) => setForm({ ...form, about: e.target.value })}
              placeholder={lang === 'hi' ? 'परिवार या अन्य विशेष विवरण...' : 'Family or additional notes...'}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-amber-600"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              {lang === 'hi' ? 'एडमिन सत्यापन नोट (केवल टीम हेतु)' : 'Admin Verification Note'}
            </label>
            <textarea
              rows={2}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder={lang === 'hi' ? 'लंबित जानकारी का विवरण...' : 'Verification note...'}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-amber-600"
            />
          </div>
        </div>

        {/* Master Admin: Mark as Married ("विवाह हो गया") */}
        {canDelete && (
          <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-rose-950">
                <input
                  type="checkbox"
                  data-testid="master-married-checkbox"
                  checked={isMarriedMarked}
                  onChange={(e) => setIsMarriedMarked(e.target.checked)}
                  className="h-4 w-4 accent-rose-700"
                />
                <HeartHandshake className="h-4 w-4 text-rose-700" />
                <span>
                  {lang === 'hi'
                    ? 'विवाह हो गया (Married — सामान्य यूज़र्स से छिपाकर Master Admin रिकॉर्ड में रखें)'
                    : 'Married (Hide from users & archive in Master Admin Married tab)'}
                </span>
              </label>

              {isMarriedMarked && (
                <button
                  type="button"
                  disabled={saving}
                  data-testid="save-married-archive-btn"
                  onClick={() =>
                    void saveWithStatus(
                      'rejected',
                      buildMarriedAdminNote(user?.email, marriedRemark)
                    )
                  }
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-1.5 text-xs font-black text-white shadow hover:bg-rose-800 disabled:opacity-50"
                >
                  <HeartHandshake className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'विवाह संपन्न सेव करें' : 'Save as Married'}</span>
                </button>
              )}
            </div>

            {isMarriedMarked && (
              <input
                type="text"
                value={marriedRemark}
                onChange={(e) => setMarriedRemark(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'विवाह संबंधी विवरण (वैकल्पिक — जैसे: दिसंबर 2026 / शाहपुर)'
                    : 'Optional marriage remark (e.g. date / place)'
                }
                className="mt-2.5 min-h-10 w-full rounded-xl border border-rose-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-rose-600"
              />
            )}
          </div>
        )}

        {/* Scrollable body closes BEFORE sticky modal footer */}
      </div>

      {/* Sticky Footer Actions (Always Reachable on Mobile) */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur-sm sm:px-5 pb-safe">
        <div>
          {canDelete && onDelete && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(submission);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3 text-xs font-extrabold text-red-700 transition hover:bg-red-600 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'प्रोफ़ाइल डिलीट करें' : 'Delete Profile'}</span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setIsMarriedMarked(false);
              void saveWithStatus('pending', isMarriedMarked ? '' : adminNote.trim());
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3.5 text-xs font-extrabold text-amber-950 transition hover:bg-amber-100 disabled:opacity-50"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{lang === 'hi' ? 'पेंडिंग में सहेजें' : 'Save as Pending'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setIsMarriedMarked(false);
              void saveWithStatus('approved', isMarriedMarked ? '' : adminNote.trim());
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              {saving
                ? lang === 'hi'
                  ? 'सहेजा जा रहा है...'
                  : 'Saving...'
                : lang === 'hi'
                  ? 'अप्रूव कर लाइव करें'
                  : 'Approve & Go Live'}
            </span>
          </button>
        </div>
      </div>
      {(originalPhotoUrl || previewUrl) && !isFieldMissingValue(originalPhotoUrl || previewUrl) && (
        <PhotoCropModal
          open={cropOpen}
          imageUrl={
            resolveDirectoryPhotoUrl(originalPhotoUrl || previewUrl) ||
            originalPhotoUrl ||
            previewUrl ||
            ''
          }
          lang={lang}
          onClose={() => setCropOpen(false)}
          onApply={(file, dataUrl) => {
            setPhotoFile(file);
            setPreviewUrl(dataUrl);
          }}
        />
      )}
    </form>
  );
}

export function MasterBiodataEditorModal({
  submission,
  pendingUpdateLink,
  existingActiveLink,
  lang,
  canDelete,
  onClose,
  onSaved,
  onLinkUpdated,
  onDelete,
}: MasterBiodataEditorModalProps) {
  useEffect(() => {
    if (!submission?.matrimonial) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [submission, onClose]);

  if (!submission?.matrimonial) return null;

  const effectiveInitialDetails = pendingUpdateLink?.updatedMatrimonial || submission.matrimonial;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="master-biodata-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-1.5 backdrop-blur-xs sm:p-4"
    >
      <div className="h-[96dvh] w-full max-w-6xl">
        <MasterBiodataEditorForm
          key={`${submission.id}-${pendingUpdateLink?.token || 'base'}`}
          submission={submission}
          initialDetails={effectiveInitialDetails}
          pendingUpdateLink={pendingUpdateLink}
          existingActiveLink={existingActiveLink}
          lang={lang}
          canDelete={canDelete}
          onClose={onClose}
          onSaved={onSaved}
          onLinkUpdated={onLinkUpdated}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
