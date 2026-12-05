import { Save, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { SansthaSectionRecord } from '../../types/sansthaCms';

interface SansthaSectionEditorModalProps {
  section: SansthaSectionRecord | null;
  onClose: () => void;
  onApplyDraft: (updated: SansthaSectionRecord) => void;
}

export function SansthaSectionEditorModal({
  section,
  onClose,
  onApplyDraft,
}: SansthaSectionEditorModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const [titleHi, setTitleHi] = useState('');
  const [subtitleHi, setSubtitleHi] = useState('');
  const [bodyHi, setBodyHi] = useState('');
  const [sourcePageRef, setSourcePageRef] = useState('');
  const [visible, setVisible] = useState(true);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [confirmationNote, setConfirmationNote] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (section) {
      setTitleHi(section.titleHi);
      setSubtitleHi(section.subtitleHi || '');
      setBodyHi(section.bodyHi);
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
      subtitleHi: subtitleHi.trim(),
      bodyHi: bodyHi.trim(),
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
      className="m-auto w-[min(94vw,42rem)] rounded-3xl border border-amber-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
    >
      {section && (
        <form onSubmit={handleSubmit} className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/70 px-5 py-4">
            <div>
              <h1 id={titleId} className="text-base font-extrabold text-red-950">
                अनुभाग संपादित करें — {section.titleHi}
              </h1>
              <p className="text-[11px] font-semibold text-amber-800">
                स्रोत संदर्भ: {section.sourcePageRef}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="बंद करें"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-amber-200 bg-white text-slate-700 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-800">
                शीर्षक (Title - हिंदी)
              </label>
              <input
                type="text"
                autoFocus
                required
                value={titleHi}
                onChange={(e) => setTitleHi(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800">
                उप-शीर्षक (Subtitle)
              </label>
              <input
                type="text"
                value={subtitleHi}
                onChange={(e) => setSubtitleHi(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800">
                मुख्य विवरण (Body Content)
              </label>
              <textarea
                rows={7}
                value={bodyHi}
                onChange={(e) => setBodyHi(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-extrabold text-slate-800">
                  पुस्तिका पृष्ठ संदर्भ (Source Ref)
                </label>
                <input
                  type="text"
                  value={sourcePageRef}
                  onChange={(e) => setSourcePageRef(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-slate-800">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={(e) => setVisible(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-amber-700"
                  />
                  <span>वेबसाइट पर दृश्य (Visible)</span>
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-amber-950">
                <input
                  type="checkbox"
                  checked={needsConfirmation}
                  onChange={(e) => setNeedsConfirmation(e.target.checked)}
                  className="h-4 w-4 rounded border-amber-300 text-amber-700"
                />
                <span>[पुष्टि आवश्यक] चिन्ह दिखाएँ</span>
              </label>
              {needsConfirmation && (
                <textarea
                  rows={2}
                  value={confirmationNote}
                  onChange={(e) => setConfirmationNote(e.target.value)}
                  placeholder="पुष्टि आवश्यक टिप्पणी लिखें..."
                  className="mt-2 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-amber-600 focus:outline-none"
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-amber-100 bg-slate-50 px-5 py-3.5">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              रद्द करें (Cancel)
            </button>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-900 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-red-950"
            >
              <Save className="h-4 w-4" />
              <span>ड्राफ्ट में लागू करें</span>
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
