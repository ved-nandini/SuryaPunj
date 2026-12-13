import {
  Award,
  Camera,
  GraduationCap,
  Images,
  Plus,
  Save,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { resolveHonourPhotoUrl } from '../data/sammelanHonours2026';
import {
  deleteKarmaHonourByMaster,
  fileToUploadUrl,
  upsertKarmaHonourByMaster,
} from '../lib/storeService';
import type { KarmaHonourRecord, Language } from '../types/models';

export const MAX_EXTRA_HONOUR_PHOTOS = 5;

export interface HonourEditorModalProps {
  open: boolean;
  category: 'medhavi' | 'samaj_gaurav';
  initialRecord: KarmaHonourRecord | null;
  defaultYear: number;
  isSeededCard: boolean;
  availableYears: number[];
  lang: Language;
  onClose: () => void;
  onSaved: (record: KarmaHonourRecord) => void;
  onDeleted: (id: string) => void;
}

function HonourEditorForm({
  category,
  initialRecord,
  defaultYear,
  isSeededCard,
  availableYears,
  lang,
  onClose,
  onSaved,
  onDeleted,
}: Omit<HonourEditorModalProps, 'open'>) {
  const { user } = useAuth();
  const isNew = !initialRecord;

  const [year, setYear] = useState<number>(initialRecord?.year || defaultYear || 2026);
  const [nameHi, setNameHi] = useState(initialRecord?.nameHi || '');
  const [nameEn, setNameEn] = useState(initialRecord?.nameEn || '');
  const [className, setClassName] = useState<'10th' | '12th'>(
    initialRecord?.className || '12th'
  );
  const [percentage, setPercentage] = useState(
    initialRecord?.percentage !== undefined ? String(initialRecord.percentage) : ''
  );
  const [schoolOrFieldHi, setSchoolOrFieldHi] = useState(initialRecord?.schoolOrFieldHi || '');
  const [designationHi, setDesignationHi] = useState(initialRecord?.designationHi || '');
  const [designationEn, setDesignationEn] = useState(initialRecord?.designationEn || '');
  const [district, setDistrict] = useState(initialRecord?.district || 'बुरहानपुर');
  const [isCouple, setIsCouple] = useState(Boolean(initialRecord?.isCouple));

  const [primaryPhotoUrl, setPrimaryPhotoUrl] = useState<string>(initialRecord?.photoUrl || '');
  const [primaryFile, setPrimaryFile] = useState<File | null>(null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(
    (initialRecord?.galleryUrls || []).slice(0, MAX_EXTRA_HONOUR_PHOTOS)
  );
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [extraPreviews, setExtraPreviews] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mergedYearChoices = Array.from(
    new Set([...availableYears, 2026, 2027, 2028, 2029, year])
  ).sort((a, b) => a - b);

  const handlePrimaryPhotoSelect = (file: File | null) => {
    if (!file) return;
    setPrimaryFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setPrimaryPhotoUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const handleExtraFilesSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = MAX_EXTRA_HONOUR_PHOTOS - galleryUrls.length - extraFiles.length;
    if (remainingSlots <= 0) {
      setError(
        lang === 'hi'
          ? `अधिकतम ${MAX_EXTRA_HONOUR_PHOTOS} अतिरिक्त मंच फ़ोटो ही जोड़ी जा सकती हैं।`
          : `Maximum ${MAX_EXTRA_HONOUR_PHOTOS} additional stage photos allowed.`
      );
      return;
    }
    const incoming = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, remainingSlots);
    setExtraFiles((prev) => [...prev, ...incoming]);
    incoming.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        setExtraPreviews((prev) => [...prev, String(reader.result)]);
      };
      reader.readAsDataURL(f);
    });
  };

  const removeSavedGalleryPhoto = (idx: number) => {
    setGalleryUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const removePendingExtraFile = (idx: number) => {
    setExtraFiles((prev) => prev.filter((_, i) => i !== idx));
    setExtraPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameHi.trim()) {
      setError(lang === 'hi' ? 'कृपया हिंदी नाम दर्ज करें।' : 'Please enter the Hindi name.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const targetId =
        initialRecord?.id ||
        `${category === 'medhavi' ? 'medhavi' : 'samaj-gaurav'}-${year}-${Date.now()}`;
      const uploadPrefix = user ? `karma/uploads/${user.uid}/honours/${targetId}` : `karma/feed/honours/${targetId}`;

      let finalPrimaryUrl = primaryPhotoUrl;
      if (primaryFile) {
        finalPrimaryUrl = await fileToUploadUrl(
          primaryFile,
          `${uploadPrefix}/primary_${Date.now()}_${primaryFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
        );
      }

      const uploadedExtras =
        extraFiles.length > 0
          ? await Promise.all(
              extraFiles.map((f, idx) =>
                fileToUploadUrl(
                  f,
                  `${uploadPrefix}/stage_${Date.now()}_${idx}_${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
                )
              )
            )
          : [];

      const combinedGallery = [...galleryUrls, ...uploadedExtras].slice(
        0,
        MAX_EXTRA_HONOUR_PHOTOS
      );

      const saved = await upsertKarmaHonourByMaster({
        id: targetId,
        category,
        year,
        bookletOrder: initialRecord?.bookletOrder ?? 900,
        nameHi: nameHi.trim(),
        nameEn: nameEn.trim() || nameHi.trim(),
        ...(category === 'medhavi'
          ? {
              className,
              percentage: Math.min(100, Math.max(0, Number(percentage) || 75)),
              schoolOrFieldHi: schoolOrFieldHi.trim() || undefined,
            }
          : {
              designationHi: designationHi.trim() || undefined,
              designationEn: designationEn.trim() || designationHi.trim() || undefined,
              isCouple,
            }),
        district: district.trim() || undefined,
        photoUrl: finalPrimaryUrl || undefined,
        galleryUrls: combinedGallery,
        updatedByUid: user?.uid,
      });

      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save honour card');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialRecord) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteKarmaHonourByMaster(initialRecord, isSeededCard);
      onDeleted(initialRecord.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const resolvedPrimary = resolveHonourPhotoUrl(primaryPhotoUrl);
  const totalStageCount = galleryUrls.length + extraFiles.length;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-3xl border-2 border-[#d4a353] bg-[#fffdf7] shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#7c1218] via-[#991b1b] to-[#b45309] px-5 py-3.5 text-white">
        <div className="flex items-center gap-2">
          {category === 'medhavi' ? (
            <GraduationCap className="h-5 w-5 text-amber-300" />
          ) : (
            <Award className="h-5 w-5 text-amber-300" />
          )}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
              Master Admin Editor
            </p>
            <h1 id="honour-editor-title" className="text-sm font-black sm:text-base">
              {isNew
                ? category === 'medhavi'
                  ? lang === 'hi'
                    ? 'नया मेधावी छात्र जोड़ें'
                    : 'Add Meritorious Student'
                  : lang === 'hi'
                    ? 'नया समाज गौरव कार्ड जोड़ें'
                    : 'Add Samaj Gaurav Honouree'
                : lang === 'hi'
                  ? 'सम्मान कार्ड व मल्टी-फ़ोटो एडिट करें'
                  : 'Edit Honour Card & Stage Gallery'}
            </h1>
          </div>
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
            {error}
          </div>
        )}

        {/* Year Selector */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
          <label className="mb-1.5 block text-xs font-extrabold text-[#7c1218]">
            {lang === 'hi' ? 'सम्मान वर्ष (Year) *' : 'Felicitation Year *'}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {mergedYearChoices.map((yr) => (
              <button
                key={yr}
                type="button"
                data-testid={`editor-year-${yr}`}
                onClick={() => setYear(yr)}
                className={`min-h-9 rounded-xl border px-3 py-1 text-xs font-black transition ${
                  year === yr
                    ? 'border-[#7c1218] bg-[#7c1218] text-amber-200 shadow-xs'
                    : 'border-amber-300 bg-white text-slate-800 hover:bg-amber-100'
                }`}
              >
                {yr}
              </button>
            ))}
            <input
              type="number"
              min={2024}
              max={2099}
              value={year}
              onChange={(e) => setYear(Number(e.target.value) || 2026)}
              aria-label="Custom Year"
              className="h-9 w-24 rounded-xl border border-amber-300 bg-white px-2.5 text-xs font-bold text-slate-900 outline-none focus:border-[#7c1218]"
            />
          </div>
        </div>

        {/* Primary Profile Photo */}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-amber-200 bg-white p-4 sm:flex-row">
          <div className="aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#d4a353] bg-[#642824] p-1 shadow-sm">
            {resolvedPrimary ? (
              <img
                src={resolvedPrimary}
                alt={nameHi || 'Preview'}
                className={`h-full w-full rounded-xl ${
                  isCouple ? 'bg-white object-contain' : 'object-cover object-top'
                }`}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-amber-200">
                <User className="h-8 w-8" />
              </div>
            )}
          </div>
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <p className="text-xs font-black text-[#7c1218]">
              {lang === 'hi'
                ? '1. मुख्य प्रोफाइल फ़ोटो (Primary Photo)'
                : '1. Primary Profile Photo'}
            </p>
            <p className="text-[11px] text-slate-600">
              {lang === 'hi'
                ? 'यह फ़ोटो सम्मान सूची के मुख्य कार्ड पर दिखाई देगी।'
                : 'Displayed on the main honour directory card.'}
            </p>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#7c1218] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#5c0c11]">
              <Camera className="h-3.5 w-3.5" />
              <span>
                {primaryFile
                  ? primaryFile.name
                  : lang === 'hi'
                    ? 'प्रोफाइल फ़ोटो चुनें / बदलें'
                    : 'Choose / Change Photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePrimaryPhotoSelect(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>

        {/* Core Info Fields */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'पूरा नाम (हिंदी में) *' : 'Full Name (Hindi) *'}
            </label>
            <input
              required
              data-testid="honour-editor-name-hi"
              value={nameHi}
              onChange={(e) => setNameHi(e.target.value)}
              placeholder={
                category === 'medhavi'
                  ? 'जैसे: कु. भूमि श्याम सिंह चौहान'
                  : 'जैसे: श्री जगदीश सिंह हजारी जी'
              }
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'नाम (English — खोज हेतु)' : 'Name (English)'}
            </label>
            <input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Ku. Bhumi Shyam Singh Chauhan"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          {category === 'medhavi' ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'कक्षा (Class) *' : 'Class *'}
                </label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value as '10th' | '12th')}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-amber-600"
                >
                  <option value="12th">{lang === 'hi' ? 'कक्षा 12वीं (12th)' : 'Class 12th'}</option>
                  <option value="10th">{lang === 'hi' ? 'कक्षा 10वीं (10th)' : 'Class 10th'}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'प्राप्त प्रतिशत (%) *' : 'Percentage (%) *'}
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={percentage}
                  onChange={(e) => setPercentage(e.target.value)}
                  placeholder="88.5"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'विद्यालय / संस्थान (वैकल्पिक)' : 'School (Optional)'}
                </label>
                <input
                  value={schoolOrFieldHi}
                  onChange={(e) => setSchoolOrFieldHi(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जिला / शहर' : 'District / City'}
                </label>
                <input
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'उपाधि / कार्य क्षेत्र (हिंदी)' : 'Designation / Field (Hindi)'}
                </label>
                <input
                  value={designationHi}
                  onChange={(e) => setDesignationHi(e.target.value)}
                  placeholder="जैसे: पूर्व विधायक, पत्रकार, डॉ., CA"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'कार्य क्षेत्र (English)' : 'Designation (English)'}
                </label>
                <input
                  value={designationEn}
                  onChange={(e) => setDesignationEn(e.target.value)}
                  placeholder="e.g. Journalist, Doctor, Educator"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जिला / क्षेत्र' : 'District / Area'}
                </label>
                <input
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
                />
              </div>

              <label className="flex min-h-11 cursor-pointer items-center gap-2 self-end rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={isCouple}
                  onChange={(e) => setIsCouple(e.target.checked)}
                  className="h-4 w-4 accent-[#7c1218]"
                />
                <span>
                  {lang === 'hi' ? 'युगल सम्मान फ़ोटो (Couple)' : 'Couple Honour Photo'}
                </span>
              </label>
            </>
          )}
        </div>

        {/* 4-5 Additional Stage / Felicitation Photos */}
        <div className="space-y-2.5 rounded-2xl border border-amber-300 bg-amber-50/50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-black text-[#7c1218]">
                <Images className="h-4 w-4 text-amber-700" />
                <span>
                  {lang === 'hi'
                    ? `2. अतिरिक्त सम्मान / मंच फ़ोटो गैलरी (${totalStageCount}/${MAX_EXTRA_HONOUR_PHOTOS})`
                    : `2. Stage / Felicitation Gallery Photos (${totalStageCount}/${MAX_EXTRA_HONOUR_PHOTOS})`}
                </span>
              </p>
              <p className="text-[11px] text-slate-600">
                {lang === 'hi'
                  ? 'कार्ड पर टच करने के बाद दिखने वाली मंच सम्मान की 4 से 5 अतिरिक्त फ़ोटोज़ यहाँ जोड़ें।'
                  : 'Upload 4-5 stage felicitation photos visible when touching this card.'}
              </p>
            </div>

            {totalStageCount < MAX_EXTRA_HONOUR_PHOTOS && (
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-1.5 text-xs font-extrabold text-[#7c1218] shadow-2xs hover:bg-amber-100">
                <Plus className="h-3.5 w-3.5" />
                <span>{lang === 'hi' ? 'फ़ोटो जोड़ें (4–5 तक)' : 'Add Stage Photos'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  data-testid="honour-editor-gallery-input"
                  className="hidden"
                  onChange={(e) => {
                    handleExtraFilesSelect(e.target.files);
                    e.currentTarget.value = '';
                  }}
                />
              </label>
            )}
          </div>

          {(galleryUrls.length > 0 || extraPreviews.length > 0) && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {galleryUrls.map((url, idx) => (
                <div
                  key={`saved-${idx}`}
                  className="relative aspect-square overflow-hidden rounded-xl border border-amber-300 bg-white shadow-2xs"
                >
                  <img
                    src={resolveHonourPhotoUrl(url)}
                    alt={`Stage ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeSavedGalleryPhoto(idx)}
                    aria-label="Remove stage photo"
                    className="absolute right-1 top-1 rounded-full bg-red-700 p-1 text-white shadow hover:bg-red-800"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {extraPreviews.map((url, idx) => (
                <div
                  key={`pending-${idx}`}
                  className="relative aspect-square overflow-hidden rounded-xl border-2 border-emerald-400 bg-white shadow-2xs"
                >
                  <img src={url} alt={`New stage ${idx + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePendingExtraFile(idx)}
                    aria-label="Remove pending stage photo"
                    className="absolute right-1 top-1 rounded-full bg-red-700 p-1 text-white shadow hover:bg-red-800"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200 bg-white px-5 py-3">
        {!isNew ? (
          <button
            type="button"
            disabled={saving || deleting}
            onClick={() => void handleDelete()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-extrabold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            <span>{deleting ? '...' : lang === 'hi' ? 'कार्ड हटाएं' : 'Delete Card'}</span>
          </button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-300 px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
          >
            {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={saving || deleting}
            data-testid="honour-editor-save-btn"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7c1218] to-[#b45309] px-5 py-2 text-xs font-black text-white shadow hover:brightness-105 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>
              {saving
                ? lang === 'hi'
                  ? 'सेव हो रहा है...'
                  : 'Saving...'
                : lang === 'hi'
                  ? 'सेव / लाइव करें'
                  : 'Save Changes'}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}

export function HonourEditorModal(props: HonourEditorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (props.open && !dialog.open) dialog.showModal();
    else if (!props.open && dialog.open) dialog.close();
  }, [props.open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="honour-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        props.onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) props.onClose();
      }}
      className="w-[95vw] max-w-2xl rounded-3xl bg-transparent p-0 shadow-2xl"
    >
      {props.open && (
        <HonourEditorForm
          key={`${props.category}-${props.initialRecord?.id || 'new'}-${props.defaultYear}`}
          category={props.category}
          initialRecord={props.initialRecord}
          defaultYear={props.defaultYear}
          isSeededCard={props.isSeededCard}
          availableYears={props.availableYears}
          lang={props.lang}
          onClose={props.onClose}
          onSaved={props.onSaved}
          onDeleted={props.onDeleted}
        />
      )}
    </dialog>
  );
}
