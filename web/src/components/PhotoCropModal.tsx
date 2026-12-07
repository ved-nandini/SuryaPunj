import { Check, Crop, RotateCcw, RotateCw, Sliders, X, ZoomIn } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Language } from '../types/models';

export interface PhotoCropModalProps {
  open: boolean;
  imageUrl: string;
  lang: Language;
  onClose: () => void;
  onApply: (croppedFile: File, previewDataUrl: string) => void;
}

export function PhotoCropModal({
  open,
  imageUrl,
  lang,
  onClose,
  onApply,
}: PhotoCropModalProps) {
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setError(null);
  }, [open, imageUrl]);

  if (!open) return null;

  const handleReset = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
  };

  const handleApplyCrop = async () => {
    const imgEl = imgRef.current;
    if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) {
      setError(lang === 'hi' ? 'फ़ोटो लोड होने की प्रतीक्षा करें।' : 'Wait for image to load.');
      return;
    }

    setApplying(true);
    setError(null);
    try {
      const targetW = 800;
      const targetH = 1000; // 4:5 portrait ratio
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);

      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
      ctx.save();
      // Preview box is 240x300, output is 800x1000 => scale factor = 800 / 240
      const scaleFactor = targetW / 240;
      ctx.translate(targetW / 2 + offsetX * scaleFactor, targetH / 2 + offsetY * scaleFactor);
      ctx.rotate((rotation * Math.PI) / 180);

      const isQuarterTurn = Math.abs(rotation % 180) === 90;
      const natW = imgEl.naturalWidth;
      const natH = imgEl.naturalHeight;
      const baseScale = Math.max(
        targetW / (isQuarterTurn ? natH : natW),
        targetH / (isQuarterTurn ? natW : natH)
      );
      const drawW = natW * baseScale * zoom;
      const drawH = natH * baseScale * zoom;
      ctx.drawImage(imgEl, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.94)
      );
      if (!blob) throw new Error('Failed to encode cropped JPEG');
      const file = new File([blob], `cropped-${Date.now()}.jpg`, { type: 'image/jpeg' });
      onApply(file, dataUrl);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'hi'
            ? 'फ़ोटो क्रॉप विफल रहा।'
            : 'Crop failed.'
      );
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs">
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-amber-200 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3 text-white">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-amber-300" />
            <h3 className="text-sm font-black sm:text-base">
              {lang === 'hi' ? 'फ़ोटो क्रॉप, रीसाइज़ व बैलेंस (4:5)' : 'Crop, Resize & Balance Photo'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-5 sm:grid-cols-12">
          {/* 4:5 Interactive Frame */}
          <div className="flex flex-col items-center justify-center sm:col-span-6">
            <div
              onPointerDown={(e) => {
                (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                dragRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: offsetX,
                  origY: offsetY,
                };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current) return;
                setOffsetX(dragRef.current.origX + (e.clientX - dragRef.current.startX));
                setOffsetY(dragRef.current.origY + (e.clientY - dragRef.current.startY));
              }}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              className="relative h-[300px] w-[240px] cursor-grab overflow-hidden rounded-2xl border-2 border-amber-500 bg-slate-100 shadow-inner active:cursor-grabbing"
            >
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Crop preview"
                crossOrigin="anonymous"
                draggable={false}
                className="pointer-events-none h-full w-full select-none object-cover"
                style={{
                  transform: `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg) scale(${zoom})`,
                  filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                  transformOrigin: 'center center',
                }}
              />
              {/* Rule of thirds guide */}
              <div className="pointer-events-none absolute inset-0 border border-white/40">
                <div className="grid h-full w-full grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="border border-white/20" />
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-2 text-[11px] font-bold text-slate-500">
              {lang === 'hi'
                ? 'फ़ोटो को खींचकर (Drag) या स्लाइडर से सेट करें'
                : 'Drag photo or use sliders to position'}
            </p>
          </div>

          {/* Sliders & Balance Controls */}
          <div className="space-y-3.5 sm:col-span-6">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <ZoomIn className="h-3.5 w-3.5 text-[#0b2c5d]" />
                  {lang === 'hi' ? 'ज़ूम / रीसाइज़' : 'Zoom / Resize'}
                </span>
                <span>{zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#0b2c5d]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  {lang === 'hi' ? 'बाएँ / दाएँ (X)' : 'Horizontal (X)'}
                </label>
                <input
                  type="range"
                  min={-140}
                  max={140}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="w-full accent-[#0b2c5d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  {lang === 'hi' ? 'ऊपर / नीचे (Y)' : 'Vertical (Y)'}
                </label>
                <input
                  type="range"
                  min={-140}
                  max={140}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="w-full accent-[#0b2c5d]"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <Sliders className="h-3.5 w-3.5 text-amber-600" />
                  {lang === 'hi' ? 'ब्राइटनेस (चमक)' : 'Brightness'}
                </span>
                <span>{brightness}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={140}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span>{lang === 'hi' ? 'कंट्रास्ट (बैलेंस)' : 'Contrast'}</span>
                <span>{contrast}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={140}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRotation((r) => (r - 90) % 360)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>-90°</span>
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>+90°</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
              >
                {lang === 'hi' ? 'रीसेट' : 'Reset'}
              </button>
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={() => void handleApplyCrop()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-xs font-black text-white shadow hover:bg-emerald-800 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>{lang === 'hi' ? 'क्रॉप लागू करें' : 'Apply Crop'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
