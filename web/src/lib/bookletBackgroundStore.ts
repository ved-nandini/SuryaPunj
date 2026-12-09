export interface SavedBgAsset {
  id: string;
  name: string;
  dataUrl: string;
}

const DB_NAME = 'suryapunj_booklet_assets';
const DB_VERSION = 1;
const STORE_NAME = 'backgrounds';
const RECORD_KEY = 'library_v1';
const LEGACY_LS_KEY = 'suryapunj_booklet_bg_library_v1';

function openAssetsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function readLegacyLocalStorage(): SavedBgAsset[] {
  try {
    const raw = localStorage.getItem(LEGACY_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedBgAsset[]) : [];
  } catch {
    return [];
  }
}

export async function loadBookletBackgrounds(): Promise<SavedBgAsset[]> {
  try {
    const db = await openAssetsDb();
    const fromIdb = await new Promise<SavedBgAsset[] | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as SavedBgAsset[]) : null);
      req.onerror = () => reject(req.error);
    });
    if (fromIdb && fromIdb.length > 0) {
      return fromIdb;
    }
    const legacy = readLegacyLocalStorage();
    if (legacy.length > 0) {
      await saveBookletBackgrounds(legacy);
      return legacy;
    }
    return fromIdb || [];
  } catch {
    return readLegacyLocalStorage();
  }
}

export async function saveBookletBackgrounds(items: SavedBgAsset[]): Promise<void> {
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(items, RECORD_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // fallback if IndexedDB blocked
  }
  try {
    localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(items));
  } catch {
    // ignore 5MB localStorage quota error since IndexedDB already persisted it
  }
}
