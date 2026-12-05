import { ArrowDown, ArrowUp, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { deleteSeaMedia, uploadSeaMedia } from '../../lib/seaCmsService';
import type { MediaCropFocus } from '../../types/sansthaCms';
import type { SeaMediaItem, SeaSectionRecord } from '../../types/seaCms';

interface SeaPhotoManagerModalProps {
  section: SeaSectionRecord | null;
  onClose: () => void;
  onUpdateMedia: (media: SeaMediaItem[]) => void;
}

const CROP_OPTIONS: Array<{ value: MediaCropFocus; labelHi: string }> = [
  { value: 'center', labelHi: 'केंद्र (Center)' },
  { value: 'top', labelHi: 'ऊपर (Top)' },
  { value: 'bottom', labelHi: 'नीचे (Bottom)' },
  { value: 'left', labelHi: 'बाएँ (Left)' },
  { value: 'right', labelHi: 'दाएँ (Right)' },
];

export function SeaPhotoManagerModal({
  section,
  onClose,
  onUpdateMedia,
}: SeaPhotoManagerModalProps) {
  const { user } = useAuth();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();

  const [items, setItems] = useState<SeaMediaItem[]>([]);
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
      const { url, storagePath } = await uploadSeaMedia(file, section.id, {
        uid: user.uid,
        email: user.email,
      });
      const nextItem: SeaMediaItem = {
        id: `sea_img_${Date.now()}`,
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

  const handleDelete = async (item: SeaMediaItem) => {
    if (!section || !user) return;
    setError(null);
    try {
      await deleteSeaMedia(item.storagePath);
      const updated = items
        .filter((m) => m.id !== item.id)
        .map((m, idx) => ({ ...m, order: idx }));
      setItems(updated);
      onUpdateMedia(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'फोटो हटाने में त्रुटि हुई।');
    }
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const normalized = copy.map((m, idx) => ({ ...m, order: idx }));
    setItems(normalized);
    onUpdateMedia(normalized);
  };

  const handleFieldChange = (
    id: string,
    field: 'captionHi' | 'altHi' | 'cropFocus',
    value: string
  ) => {
    const updated = items.map((item) =>
      item.id === id ? { ...item, [field]: value } : item
    );
    setItems(updated);
    onUpdateMedia(updated);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="m-auto w-[min(95vw,48rem)] rounded-3xl border border-blue-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
    >
      {section && (
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/80 px-5 py-4">
            <div className="flex items-center gap-2">
              <ImagePlus className="h-5 w-5 text-blue-800" />
              <div>
                <h1 id={titleId} className="text-base font-extrabold text-blue-950">
                  SEA फोटो प्रबंधन — {section.titleHi}
                </h1>
                <p className="text-[11px] font-semibold text-blue-800">
                  Storage पथ: /sea/media/{section.id}/ • केवल स्वीकृत इमेज ही पब्लिश करें
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="बंद करें"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-white text-slate-700 hover:bg-blue-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800"
              >
                {error}
              </div>
            )}

            <div className="rounded-2xl border border-dashed border-blue-300 bg-blue-50/40 p-4">
              <p className="text-xs font-extrabold text-blue-950">नया फोटो अपलोड करें (PNG / JPG / WebP)</p>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="फोटो कैप्शन (हिंदी में)"
                  value={captionHi}
                  onChange={(e) => setCaptionHi(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Alt टेक्स्ट (एक्सेसिबिलिटी हेतु)"
                  value={altHi}
                  onChange={(e) => setAltHi(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFile}
                  disabled={uploading}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-900 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'अपलोड हो रहा है...' : 'डिवाइस से फोटो चुनें'}</span>
                </button>
                <span className="text-[11px] font-medium text-slate-600">
                  अधिकतम आकार: 10 MB • अपलोड के बाद &quot;ड्राफ़्ट सहेजें&quot; या &quot;पब्लिश करें&quot; दबाएँ
                </span>
              </div>
            </div>

            {items.length === 0 ? (
              <p className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs font-semibold text-slate-600">
                इस अनुभाग में अभी कोई फोटो अपलोड नहीं किया गया है।
              </p>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center"
                  >
                    <img
                      src={item.url}
                      alt={item.altHi}
                      className="h-20 w-28 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={item.captionHi}
                        onChange={(e) => handleFieldChange(item.id, 'captionHi', e.target.value)}
                        placeholder="कैप्शन"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={item.altHi}
                          onChange={(e) => handleFieldChange(item.id, 'altHi', e.target.value)}
                          placeholder="Alt टेक्स्ट"
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                        />
                        <select
                          value={item.cropFocus || 'center'}
                          onChange={(e) => handleFieldChange(item.id, 'cropFocus', e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                        >
                          {CROP_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              फ़ोकस: {opt.labelHi}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        aria-label="ऊपर ले जाएँ"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === items.length - 1}
                        aria-label="नीचे ले जाएँ"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label="फोटो हटाएँ"
                        className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl bg-blue-800 px-5 py-2 text-xs font-bold text-white hover:bg-blue-900"
            >
              पूर्ण हुआ
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
