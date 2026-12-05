import { ArrowDown, ArrowUp, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { deleteSansthaMedia, uploadSansthaMedia } from '../../lib/sansthaCmsService';
import type {
  MediaCropFocus,
  SansthaMediaItem,
  SansthaSectionRecord,
} from '../../types/sansthaCms';

interface SansthaPhotoManagerModalProps {
  section: SansthaSectionRecord | null;
  onClose: () => void;
  onUpdateMedia: (media: SansthaMediaItem[]) => void;
}

const CROP_OPTIONS: Array<{ value: MediaCropFocus; labelHi: string }> = [
  { value: 'center', labelHi: 'केंद्र (Center)' },
  { value: 'top', labelHi: 'ऊपर (Top)' },
  { value: 'bottom', labelHi: 'नीचे (Bottom)' },
  { value: 'left', labelHi: 'बाएँ (Left)' },
  { value: 'right', labelHi: 'दाएँ (Right)' },
];

export function SansthaPhotoManagerModal({
  section,
  onClose,
  onUpdateMedia,
}: SansthaPhotoManagerModalProps) {
  const { user } = useAuth();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();

  const [items, setItems] = useState<SansthaMediaItem[]>([]);
  const [captionHi, setCaptionHi] = useState('');
  const [altHi, setAltHi] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (section) {
      setItems([...section.media].sort((a, b) => a.order - b.order));
      setError(null);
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

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !section || !user) return;
    setUploading(true);
    setError(null);
    try {
      const { url, storagePath } = await uploadSansthaMedia(file, section.id, {
        uid: user.uid,
        email: user.email,
      });
      const nextItem: SansthaMediaItem = {
        id: `img_${Date.now()}`,
        url,
        storagePath,
        captionHi: captionHi.trim() || section.titleHi,
        altHi: altHi.trim() || captionHi.trim() || section.titleHi,
        cropFocus: 'center',
        order: items.length,
        uploadedAt: new Date().toISOString(),
        uploadedBy: user.email,
      };
      const updated = [...items, nextItem];
      setItems(updated);
      onUpdateMedia(updated);
      setCaptionHi('');
      setAltHi('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'फोटो अपलोड विफल रहा।');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (item: SansthaMediaItem) => {
    if (!section || !user) return;
    setError(null);
    try {
      if (item.storagePath) {
        await deleteSansthaMedia(item.storagePath, section.id, {
          uid: user.uid,
          email: user.email,
        });
      }
      const updated = items
        .filter((x) => x.id !== item.id)
        .map((x, idx) => ({ ...x, order: idx }));
      setItems(updated);
      onUpdateMedia(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'फोटो हटाने में त्रुटि हुई।');
    }
  };

  const handleMove = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((item, i) => ({ ...item, order: i }));
    setItems(reordered);
    onUpdateMedia(reordered);
  };

  const handleFieldChange = (
    id: string,
    patch: Partial<Pick<SansthaMediaItem, 'captionHi' | 'altHi' | 'cropFocus'>>
  ) => {
    const updated = items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    setItems(updated);
    onUpdateMedia(updated);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="m-auto w-[min(95vw,46rem)] rounded-3xl border border-amber-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
    >
      {section && (
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/70 px-5 py-4">
            <div>
              <h1 id={titleId} className="text-base font-extrabold text-red-950">
                फोटो प्रबंधन — {section.titleHi}
              </h1>
              <p className="text-[11px] font-medium text-amber-900">
                केवल वास्तविक व सत्यापित फोटो अपलोड करें (पुस्तिका स्कैन स्वतः प्रकाशित नहीं किए जाते)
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
            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-800"
              >
                {error}
              </div>
            )}

            {/* Upload box */}
            <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/40 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={captionHi}
                  onChange={(e) => setCaptionHi(e.target.value)}
                  placeholder="फोटो कैप्शन (हिंदी)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={altHi}
                  onChange={(e) => setAltHi(e.target.value)}
                  placeholder="Alt विवरण (Accessibility हेतु)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <button
                  type="button"
                  autoFocus
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-900 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-red-950 disabled:opacity-60"
                >
                  {uploading ? <Upload className="h-4 w-4 animate-bounce" /> : <ImagePlus className="h-4 w-4" />}
                  <span>{uploading ? 'अपलोड हो रहा है...' : 'नया फोटो अपलोड करें (अधिकतम 10 MB)'}</span>
                </button>
              </div>
            </div>

            {/* Existing media list */}
            {items.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-xs font-semibold text-slate-500">
                इस अनुभाग में अभी कोई फोटो अपलोड नहीं किया गया है।
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center"
                  >
                    <img
                      src={item.url}
                      alt={item.altHi}
                      className="h-24 w-full shrink-0 rounded-xl border border-amber-100 object-cover sm:w-32"
                    />
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={item.captionHi}
                        onChange={(e) => handleFieldChange(item.id, { captionHi: e.target.value })}
                        placeholder="कैप्शन"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                      />
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={item.altHi}
                          onChange={(e) => handleFieldChange(item.id, { altHi: e.target.value })}
                          placeholder="Alt टेक्स्ट"
                          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <select
                          value={item.cropFocus || 'center'}
                          onChange={(e) =>
                            handleFieldChange(item.id, {
                              cropFocus: e.target.value as MediaCropFocus,
                            })
                          }
                          aria-label="क्रॉप फ़ोकस"
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                        >
                          {CROP_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.labelHi}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        aria-label="ऊपर ले जाएँ"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === items.length - 1}
                        aria-label="नीचे ले जाएँ"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label="फोटो हटाएँ"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-amber-100 bg-slate-50 px-5 py-3.5">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-11 rounded-xl bg-red-900 px-5 py-2 text-xs font-extrabold text-white hover:bg-red-950"
            >
              पूर्ण (Done)
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
