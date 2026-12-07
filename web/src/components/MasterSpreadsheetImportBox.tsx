import { CheckCircle2, Database, FileSpreadsheet, Upload } from 'lucide-react';
import { useMemo, useState, type ChangeEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { SAMMELAN_DIRECTORY_2026 } from '../data/sammelanDirectory2026';
import { isSameMatrimonialIdentity } from '../lib/biodataCompleteness';
import { parseSpreadsheetRowsToMatrimonial } from '../lib/matrimonialImport';
import {
  importMatrimonialEntriesBatch,
  syncDirectoryDatasetToFirestore,
} from '../lib/storeService';
import type { KarmaSubmission, Language, MatrimonialDetails } from '../types/models';

export interface MasterSpreadsheetImportBoxProps {
  lang: Language;
  existingCount: number;
  existingProfiles?: KarmaSubmission[];
  onImported: () => Promise<void> | void;
}

export function MasterSpreadsheetImportBox({
  lang,
  existingCount,
  existingProfiles = [],
  onImported,
}: MasterSpreadsheetImportBoxProps) {
  const { user, isMasterAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [rawInput, setRawInput] = useState('');
  const [defaultGender, setDefaultGender] = useState<'groom' | 'bride'>('groom');
  const [parsedPreview, setParsedPreview] = useState<MatrimonialDetails[]>([]);
  const [importing, setImporting] = useState(false);
  const [syncingSeed, setSyncingSeed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const unsyncedCount = useMemo(() => {
    if (existingProfiles.length === 0) return SAMMELAN_DIRECTORY_2026.length;
    const byId = new Set(existingProfiles.map((p) => p.id));
    const byRef = new Set(existingProfiles.map((p) => p.refCode));
    return SAMMELAN_DIRECTORY_2026.filter(
      (entry) =>
        !byId.has(entry.id) &&
        !byRef.has(entry.refCode) &&
        !existingProfiles.some((existing) =>
          isSameMatrimonialIdentity(existing.matrimonial, entry.matrimonial)
        )
    ).length;
  }, [existingProfiles]);

  if (!isMasterAdmin || !user) return null;

  const handleSyncDataset = async () => {
    setSyncingSeed(true);
    setMessage(null);
    try {
      const res = await syncDirectoryDatasetToFirestore(
        {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        },
        { refreshExisting: false }
      );
      setMessage(
        lang === 'hi'
          ? `${res.createdCount} नए रिकॉर्ड्स Pending स्थिति में Firestore में जुड़ गए (${res.skippedCount} पहले से मौजूद रिकॉर्ड्स बिना डुप्लीकेट सुरक्षित रहे)।`
          : `Added ${res.createdCount} new profiles as Pending (${res.skippedCount} existing profiles preserved without duplicates).`
      );
      await onImported();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncingSeed(false);
    }
  };

  const handleParse = (text: string) => {
    setRawInput(text);
    setParsedPreview(parseSpreadsheetRowsToMatrimonial(text, defaultGender));
    setMessage(null);
  };

  const handleCsvUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleParse(text);
  };

  const handleImport = async () => {
    if (parsedPreview.length === 0) return;
    setImporting(true);
    setMessage(null);
    try {
      const imported = await importMatrimonialEntriesBatch(
        parsedPreview,
        {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        },
        existingCount + 1
      );
      setRawInput('');
      setParsedPreview([]);
      setMessage(
        lang === 'hi'
          ? `${imported.length} वर/वधू प्रोफ़ाइल बिना फ़ोटो (Blank Photo Ready) के निर्देशिका में जुड़ गईं।`
          : `Imported ${imported.length} directory entries with blank photo placeholders.`
      );
      await onImported();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#0b2c5d]/20 bg-[#fdf8eb] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-[#0b2c5d]" />
          <div>
            <h4 className="text-xs font-black text-[#0b2c5d] sm:text-sm">
              {lang === 'hi'
                ? 'Excel / CSV वर-वधू बल्क इम्पोर्ट (Blank Photo Ready)'
                : 'Excel / CSV Matrimonial Bulk Importer'}
            </h4>
            <p className="text-[11px] text-slate-600">
              {lang === 'hi'
                ? 'Excel से कॉपी-पेस्ट करें या .csv अपलोड करें — सभी कार्ड खाली फ़ोटो प्लेसहोल्डर के साथ बनेंगे।'
                : 'Paste Excel rows or upload CSV — cards publish cleanly with blank photos for later upload.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unsyncedCount === 0 ? (
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              <span>
                {lang === 'hi'
                  ? `सभी ${SAMMELAN_DIRECTORY_2026.length} शीट रिकॉर्ड्स सिंक हैं (0 नए शेष)`
                  : `All ${SAMMELAN_DIRECTORY_2026.length} Sheet Profiles Synced`}
              </span>
            </span>
          ) : (
            <button
              type="button"
              disabled={syncingSeed}
              onClick={() => void handleSyncDataset()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-amber-700 disabled:opacity-50"
            >
              <Database className="h-3.5 w-3.5" />
              <span>
                {syncingSeed
                  ? lang === 'hi'
                    ? 'सिंक हो रहा है...'
                    : 'Syncing...'
                  : lang === 'hi'
                    ? `${unsyncedCount} नए रिकॉर्ड्स Pending में सिंक करें`
                    : `Sync ${unsyncedCount} New Profiles as Pending`}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="min-h-11 rounded-xl bg-[#0b2c5d] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#133c7a]"
          >
            {open
              ? lang === 'hi'
                ? 'बंद करें'
                : 'Close'
              : lang === 'hi'
                ? 'शीट इम्पोर्ट खोलें'
                : 'Open Bulk Import'}
          </button>
        </div>
      </div>

      {message && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{message}</span>
        </div>
      )}

      {open && (
        <div className="mt-3 space-y-3 border-t border-amber-300/60 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-50">
              <Upload className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'CSV फ़ाइल चुनें' : 'Choose CSV File'}</span>
              <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={handleCsvUpload} />
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'डिफ़ॉल्ट वर्ग:' : 'Default:'}
              </span>
              <select
                value={defaultGender}
                onChange={(e) => {
                  const next = e.target.value as 'groom' | 'bride';
                  setDefaultGender(next);
                  setParsedPreview(parseSpreadsheetRowsToMatrimonial(rawInput, next));
                }}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold"
              >
                <option value="groom">{lang === 'hi' ? 'वर (Groom)' : 'Groom'}</option>
                <option value="bride">{lang === 'hi' ? 'वधू (Bride)' : 'Bride'}</option>
              </select>
            </div>
          </div>

          <textarea
            rows={4}
            value={rawInput}
            onChange={(e) => handleParse(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'यहाँ Excel से कॉलम कॉपी-पेस्ट करें (क्रमांक, वर/वधू, नाम, पिता, माता, जन्मतिथि, कद, रंग, शिक्षा, गोत्र, मामा गोत्र, व्यवसाय, मासिक आय, घर का पता, अभिभावक नं.)'
                : 'Paste tab/comma-separated rows here with header or positional columns...'
            }
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-amber-600"
          />

          {parsedPreview.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-white px-3.5 py-2.5">
              <span className="text-xs font-extrabold text-[#0b2c5d]">
                {lang === 'hi'
                  ? `तैयार प्रविष्टियाँ: ${parsedPreview.length} (Blank Photo Slots)`
                  : `Ready to import: ${parsedPreview.length} entries`}
              </span>
              <button
                type="button"
                disabled={importing}
                onClick={handleImport}
                className="min-h-11 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-800 disabled:opacity-50"
              >
                {importing
                  ? lang === 'hi'
                    ? 'अपलोड हो रहा है...'
                    : 'Importing...'
                  : lang === 'hi'
                    ? 'डायरेक्टरी में जोड़ें'
                    : 'Import to Directory'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
