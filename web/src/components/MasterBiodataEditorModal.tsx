import { Camera, CheckCircle2, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import { isStagingReadOnly } from '../lib/firebase';
import { fileToUploadUrl, updateMatrimonialEntryByAdmin } from '../lib/storeService';
import type { KarmaSubmission, Language, MatrimonialDetails, ModerationStatus } from '../types/models';

export interface MasterBiodataEditorModalProps {
  submission: KarmaSubmission | null;
  lang: Language;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

function MasterBiodataEditorForm({
  submission,
  initialDetails,
  lang,
  onClose,
  onSaved,
}: {
  submission: KarmaSubmission;
  initialDetails: MatrimonialDetails;
  lang: Language;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const [form, setForm] = useState<MatrimonialDetails>(() => ({ ...initialDetails }));
  const [status, setStatus] = useState<ModerationStatus>(submission.status);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(initialDetails.photoUrl);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (file: File | null) => {
    setPhotoFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setPreviewUrl(String(reader.result));
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      let nextPhotoUrl = previewUrl;
      if (photoFile) {
        nextPhotoUrl = await fileToUploadUrl(
          photoFile,
          `karma/directory/photos/${submission.id}_${Date.now()}_${photoFile.name}`
        );
      }
      await updateMatrimonialEntryByAdmin(
        submission.id,
        {
          ...form,
          photoUrl: nextPhotoUrl || undefined,
        },
        status
      );
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-h-[88dvh] overflow-y-auto rounded-3xl border-2 border-amber-300 bg-white"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-amber-200 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3.5 text-white">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Master Admin • {submission.refCode}
          </span>
          <h2 id="master-biodata-editor-title" className="text-sm font-extrabold sm:text-base">
            {lang === 'hi' ? 'वर/वधू फ़ोटो व बायोडाटा संपादित करें' : 'Edit Portrait Photo & Biodata'}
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

      <div className="space-y-4 p-5">
        {isStagingReadOnly && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
            {lang === 'hi'
              ? 'स्टेजिंग रीड-ओनली मोड: यहाँ सैंपल एडिट फ़ॉर्म देख सकते हैं, लाइव डेटा में सेव प्रोडक्शन से होगा।'
              : 'Staging Read-Only mode: Editing form preview only; saving to Production is disabled.'}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-800">
            {error}
          </div>
        )}

        {/* 4:5 Portrait Upload Area */}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 sm:flex-row">
          <div className="aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-400 bg-white shadow-sm">
            {previewUrl ? (
              <img
                src={resolveDirectoryPhotoUrl(previewUrl)}
                alt={form.candidateName}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center text-center text-amber-800">
                <Camera className="h-6 w-6" />
                <span className="mt-1 text-[10px] font-bold">4:5 Photo</span>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2 text-center sm:text-left">
            <p className="text-xs font-extrabold text-slate-900">
              {lang === 'hi' ? 'प्रोफ़ाइल फ़ोटो (4:5 पोर्ट्रेट)' : 'Candidate Portrait Photo (4:5)'}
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
              {previewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPreviewUrl(undefined);
                  }}
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'फ़ोटो हटाएँ' : 'Clear Photo'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'क्रमांक (Serial No.)' : 'Serial No.'}
            </label>
            <input
              value={form.serialNo || ''}
              onChange={(e) => setForm({ ...form, serialNo: e.target.value })}
              placeholder="01"
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'वर / वधू व स्थिति' : 'Category & Status'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as 'groom' | 'bride' })}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold outline-none focus:border-amber-600"
              >
                <option value="groom">{lang === 'hi' ? 'वर (युवक)' : 'Groom'}</option>
                <option value="bride">{lang === 'hi' ? 'वधू (युवती)' : 'Bride'}</option>
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ModerationStatus)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold outline-none focus:border-amber-600"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
            </label>
            <input
              required
              value={form.candidateName}
              onChange={(e) => setForm({ ...form, candidateName: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'पिता का नाम *' : "Father's Name *"}
            </label>
            <input
              required
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'माता का नाम' : "Mother's Name"}
            </label>
            <input
              value={form.motherName}
              onChange={(e) => setForm({ ...form, motherName: e.target.value })}
              placeholder="—"
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'जन्म तिथि *' : 'DOB / Age *'}
            </label>
            <input
              required
              value={form.dobOrAge}
              onChange={(e) => setForm({ ...form, dobOrAge: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'कद (ऊंचाई)' : 'Height'}
            </label>
            <input
              value={form.height}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'रंग (Complexion)' : 'Complexion'}
            </label>
            <input
              value={form.complexion || ''}
              onChange={(e) => setForm({ ...form, complexion: e.target.value })}
              placeholder="गोरा"
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'गोत्र *' : 'Gotra *'}
            </label>
            <input
              required
              value={form.gotraOrKul}
              onChange={(e) => setForm({ ...form, gotraOrKul: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'मामा का गोत्र' : 'Mama Gotra'}
            </label>
            <input
              value={form.mamaGotra || ''}
              onChange={(e) => setForm({ ...form, mamaGotra: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'शिक्षा *' : 'Education *'}
            </label>
            <input
              required
              value={form.education}
              onChange={(e) => setForm({ ...form, education: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'व्यवसाय *' : 'Occupation *'}
            </label>
            <input
              required
              value={form.occupation}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'मासिक आय' : 'Monthly Income'}
            </label>
            <input
              value={form.monthlyIncome || ''}
              onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })}
              placeholder="₹ 50,000"
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'अभिभावक नं. *' : 'Guardian Phone(s) *'}
            </label>
            <input
              required
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            {lang === 'hi' ? 'घर का पता *' : 'Full Home Address *'}
          </label>
          <input
            required
            value={form.cityState}
            onChange={(e) => setForm({ ...form, cityState: e.target.value })}
            className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-600"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={saving || isStagingReadOnly}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {saving
                ? lang === 'hi'
                  ? 'सहेजा जा रहा है...'
                  : 'Saving...'
                : lang === 'hi'
                  ? 'बदलाव सहेजें'
                  : 'Save Changes'}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}

export function MasterBiodataEditorModal({
  submission,
  lang,
  onClose,
  onSaved,
}: MasterBiodataEditorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (submission?.matrimonial && !dialog.open) dialog.showModal();
    else if (!submission?.matrimonial && dialog.open) dialog.close();
  }, [submission]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="master-biodata-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full max-w-2xl rounded-3xl bg-white p-0 shadow-2xl"
    >
      {submission?.matrimonial && (
        <MasterBiodataEditorForm
          key={submission.id}
          submission={submission}
          initialDetails={submission.matrimonial}
          lang={lang}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </dialog>
  );
}
