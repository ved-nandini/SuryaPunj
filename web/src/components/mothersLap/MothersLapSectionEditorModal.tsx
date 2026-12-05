import { Save, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { MothersLapSectionRecord } from '../../types/mothersLapCms';

interface MothersLapSectionEditorModalProps {
  section: MothersLapSectionRecord | null;
  onClose: () => void;
  onApplyDraft: (updated: MothersLapSectionRecord) => void;
}

export function MothersLapSectionEditorModal({
  section,
  onClose,
  onApplyDraft,
}: MothersLapSectionEditorModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const [titleHi, setTitleHi] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [subtitleHi, setSubtitleHi] = useState('');
  const [subtitleEn, setSubtitleEn] = useState('');
  const [bodyHi, setBodyHi] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [sourcePageRef, setSourcePageRef] = useState('');
  const [visible, setVisible] = useState(true);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [confirmationNote, setConfirmationNote] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (section) {
      setTitleHi(section.titleHi);
      setTitleEn(section.titleEn);
      setSubtitleHi(section.subtitleHi || '');
      setSubtitleEn(section.subtitleEn || '');
      setBodyHi(section.bodyHi);
      setBodyEn(section.bodyEn || '');
      setSourcePageRef(section.sourcePageRef);
      setVisible(section.visible);
      setNeedsConfirmation(Boolean(section.needsConfirmation));
      setConfirmationNote(section.confirmationNote || '');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [section]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
      if (dialog.open) dialog.close();
    }
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!section) return;
    onApplyDraft({
      ...section,
      titleHi: titleHi.trim() || section.titleHi,
      titleEn: titleEn.trim() || section.titleEn,
      subtitleHi: subtitleHi.trim(),
      subtitleEn: subtitleEn.trim(),
      bodyHi: bodyHi.trim(),
      bodyEn: bodyEn.trim(),
      sourcePageRef: sourcePageRef.trim() || section.sourcePageRef,
      visible,
      needsConfirmation,
      confirmationNote: needsConfirmation ? confirmationNote.trim() : undefined,
    });
    handleClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="m-auto w-[min(94vw,46rem)] rounded-3xl border border-pink-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
    >
      {section && (
        <form onSubmit={handleSubmit} className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-pink-100 bg-pink-50/80 px-5 py-4">
            <div>
              <h1 id={titleId} className="text-base font-extrabold text-pink-950">
                Mother&apos;s Lap अनुभाग संपादित करें — {section.titleHi}
              </h1>
              <p className="text-[11px] font-semibold text-pink-800">
                आंतरिक स्रोत संदर्भ (केवल Master Admin): {section.sourcePageRef}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="बंद करें"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-pink-200 bg-white text-slate-700 hover:bg-pink-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-bold text-slate-700">शीर्षक (हिंदी)</span>
                <input
                  type="text"
                  value={titleHi}
                  onChange={(e) => setTitleHi(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-pink-600 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-slate-700">Title (English)</span>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-pink-600 focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-bold text-slate-700">उप-शीर्षक (हिंदी)</span>
                <input
                  type="text"
                  value={subtitleHi}
                  onChange={(e) => setSubtitleHi(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-pink-600 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-slate-700">Subtitle (English)</span>
                <input
                  type="text"
                  value={subtitleEn}
                  onChange={(e) => setSubtitleEn(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-pink-600 focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-bold text-slate-700">मुख्य सामग्री (हिंदी)</span>
              <textarea
                rows={4}
                value={bodyHi}
                onChange={(e) => setBodyHi(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-pink-600 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-slate-700">
                Main Content (English — मूल पाठ सुरक्षित)
              </span>
              <textarea
                rows={4}
                value={bodyEn}
                onChange={(e) => setBodyEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-pink-600 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-slate-700">
                पुस्तिका पृष्ठ संदर्भ (केवल एडमिन हेतु)
              </span>
              <input
                type="text"
                value={sourcePageRef}
                onChange={(e) => setSourcePageRef(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-pink-600 focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="h-4 w-4 rounded accent-pink-700"
                />
                <span>सार्वजनिक प्रोफ़ाइल पर दृश्यमान रखें</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-amber-900">
                <input
                  type="checkbox"
                  checked={needsConfirmation}
                  onChange={(e) => setNeedsConfirmation(e.target.checked)}
                  className="h-4 w-4 rounded accent-amber-700"
                />
                <span>पुष्टि प्रतीक्षित (Needs Confirmation)</span>
              </label>
            </div>

            {needsConfirmation && (
              <label className="block">
                <span className="text-xs font-bold text-amber-900">पुष्टि टिप्पणी</span>
                <input
                  type="text"
                  value={confirmationNote}
                  onChange={(e) => setConfirmationNote(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-pink-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-pink-800"
            >
              <Save className="h-3.5 w-3.5" />
              <span>ड्राफ़्ट में लागू करें</span>
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
