import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import sammelanFlyer from '../assets/media/sammelan_flyer.jpg';
import sammelanPoster from '../assets/media/sammelan_poster.jpg';
import { SAMMELAN_DIRECTORY_2026 } from '../data/sammelanDirectory2026';
import {
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isSameMatrimonialIdentity,
  normalizeMaxTwoPhones,
  NOT_AVAILABLE_TEXT,
  parseRecycledAdminNote,
  stripLegacySheetSerialAbout,
} from './biodataCompleteness';
import {
  buildDuplicateFingerprint,
  checkSubmissionAgainstPool,
  compareDuplicateFingerprints,
  type DuplicateCheckHit,
  type DuplicateFingerprintDoc,
} from './duplicateDetector';
import {
  clampFeedImages,
  decodeLegacyFeedBody,
  encodeLegacyFeedBody,
  sortKarmaFeedPosts,
} from './karmaFeedCountdown';
import {
  PROFILE_UPDATE_MAX_OPENS,
  PROFILE_UPDATE_MAX_PHOTOS,
  generateUpdateToken,
  isUpdateLinkExpired,
  mergeUpdatedPhotosWithPrimary,
} from './profileUpdateLinks';
import type {
  AdminRoleAssignment,
  AppKarmaConfig,
  KarmaFeedPost,
  KarmaHonourRecord,
  KarmaPayment,
  KarmaProfileUpdateLink,
  KarmaSubmission,
  KarmaVideo,
  MatrimonialDetails,
  ModerationStatus,
  UserProfile,
  UserRole,
} from '../types/models';
import { auth, db, hasStorageBucket, isFirebaseConfigured, storage } from './firebase';
import {
  isFirestoreQuotaError,
  isFirestoreRecoverableReadError,
  stripUndefined,
  toIsoString,
} from './firestoreUtils';
import {
  applyOptimisticPaymentUpsert,
  applyOptimisticSubmissionPatch,
  applyOptimisticSubmissionUpsert,
  enqueueOutboxItem,
  getPendingOutbox,
  getPendingOutboxCount,
  isSnapshotFresh,
  markSnapshotsStale,
  readSnapshotEntry,
  removeOutboxItem,
  subscribeOutboxChanges,
  updateOutboxItemError,
  writeSnapshotEntry,
} from './offlineSyncCache';

export { getPendingOutboxCount, subscribeOutboxChanges };

const DRAWABLE_MEDIA_MAP: Record<string, string> = {
  media_sammelan_poster: sammelanPoster,
  media_sammelan_flyer: sammelanFlyer,
};

function mapFeedDoc(id: string, raw: Record<string, unknown>): KarmaFeedPost {
  const drawableKey = typeof raw.drawableKey === 'string' ? raw.drawableKey : undefined;
  const rawImage = typeof raw.imageUrl === 'string' && raw.imageUrl ? raw.imageUrl : undefined;
  const resolvedSingle = rawImage ?? (drawableKey ? DRAWABLE_MEDIA_MAP[drawableKey] : undefined);
  const rawBodyEn = typeof raw.bodyEn === 'string' ? raw.bodyEn : '';
  const { cleanBodyEn, meta } = decodeLegacyFeedBody(rawBodyEn);
  const rawImageUrls = Array.isArray(raw.imageUrls)
    ? raw.imageUrls.filter((u): u is string => typeof u === 'string' && Boolean(u))
    : meta?.imgs;
  const imageUrls = clampFeedImages(rawImageUrls, resolvedSingle);
  const base = raw as unknown as Omit<KarmaFeedPost, 'id'>;
  return {
    ...base,
    id,
    bodyEn: cleanBodyEn,
    postFormat: base.postFormat ?? meta?.pf,
    aspectRatio: base.aspectRatio ?? meta?.ar,
    programId: base.programId ?? meta?.pid,
    programTitleHi: base.programTitleHi ?? meta?.pthi,
    programTitleEn: base.programTitleEn ?? meta?.pten,
    eventDateIso: base.eventDateIso ?? meta?.ed,
    notifyEnabled: base.notifyEnabled ?? meta?.ne,
    videoUrl: base.videoUrl ?? meta?.vu,
    videoSourceType: base.videoSourceType ?? meta?.vst,
    imageUrl: imageUrls[0] ?? resolvedSingle,
    imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
    drawableKey,
    createdAt: toIsoString(raw.createdAt),
  };
}

function sanitizeNestedMatrimonialAbout(
  val: unknown
): Record<string, unknown> | undefined {
  if (!val || typeof val !== 'object') return undefined;
  const mat = val as Record<string, unknown>;
  if (typeof mat.about !== 'string') return mat;
  const cleanedAbout = stripLegacySheetSerialAbout(mat.about);
  if (cleanedAbout === mat.about) return mat;
  const copy = { ...mat };
  if (cleanedAbout) {
    copy.about = cleanedAbout;
  } else {
    delete copy.about;
  }
  return copy;
}

function normalizeSubmissionRecord(sub: KarmaSubmission): KarmaSubmission {
  if (!sub.matrimonial || typeof sub.matrimonial.about !== 'string') return sub;
  const cleanedAbout = stripLegacySheetSerialAbout(sub.matrimonial.about);
  if (cleanedAbout === sub.matrimonial.about) return sub;
  const nextMat = { ...sub.matrimonial };
  if (cleanedAbout) {
    nextMat.about = cleanedAbout;
  } else {
    delete nextMat.about;
  }
  return { ...sub, matrimonial: nextMat };
}

function mapWithCreatedAt<T extends { id: string; createdAt: string }>(
  id: string,
  raw: Record<string, unknown>
): T {
  const mapped: Record<string, unknown> = {
    ...raw,
    id,
    createdAt: toIsoString(raw.createdAt),
  };
  if (raw.matrimonial && typeof raw.matrimonial === 'object') {
    mapped.matrimonial = sanitizeNestedMatrimonialAbout(raw.matrimonial);
  }
  if (raw.candidateSnapshot && typeof raw.candidateSnapshot === 'object') {
    mapped.candidateSnapshot = sanitizeNestedMatrimonialAbout(raw.candidateSnapshot);
  }
  if (raw.updatedMatrimonial && typeof raw.updatedMatrimonial === 'object') {
    mapped.updatedMatrimonial = sanitizeNestedMatrimonialAbout(raw.updatedMatrimonial);
  }
  return mapped as unknown as T;
}

// Clean placeholder SVG UPI QR code until Master Admin uploads the official UPI QR
const DEFAULT_QR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
    <rect width="220" height="220" rx="16" fill="#ffffff"/>
    <rect x="16" y="16" width="54" height="54" rx="6" fill="none" stroke="#1e293b" stroke-width="8"/>
    <rect x="30" y="30" width="26" height="26" rx="2" fill="#b45309"/>
    <rect x="150" y="16" width="54" height="54" rx="6" fill="none" stroke="#1e293b" stroke-width="8"/>
    <rect x="164" y="30" width="26" height="26" rx="2" fill="#b45309"/>
    <rect x="16" y="150" width="54" height="54" rx="6" fill="none" stroke="#1e293b" stroke-width="8"/>
    <rect x="30" y="164" width="26" height="26" rx="2" fill="#b45309"/>
    <g fill="#1e293b">
      <rect x="86" y="20" width="12" height="12"/><rect x="110" y="20" width="12" height="12"/>
      <rect x="98" y="36" width="12" height="12"/><rect x="122" y="36" width="12" height="12"/>
      <rect x="86" y="54" width="12" height="12"/><rect x="110" y="54" width="24" height="12"/>
      <rect x="20" y="88" width="12" height="12"/><rect x="44" y="88" width="24" height="12"/>
      <rect x="86" y="88" width="48" height="44" rx="8" fill="#fef3c7" stroke="#b45309" stroke-width="3"/>
      <text x="110" y="115" text-anchor="middle" font-size="14" font-weight="bold" fill="#92400e">UPI QR</text>
      <rect x="150" y="88" width="12" height="24"/><rect x="174" y="88" width="24" height="12"/>
      <rect x="150" y="124" width="24" height="12"/><rect x="186" y="112" width="12" height="24"/>
      <rect x="86" y="150" width="12" height="24"/><rect x="110" y="150" width="24" height="12"/>
      <rect x="150" y="150" width="12" height="12"/><rect x="174" y="150" width="24" height="24"/>
      <rect x="98" y="186" width="24" height="12"/><rect x="134" y="174" width="24" height="24"/>
      <rect x="174" y="186" width="24" height="12"/>
    </g>
  </svg>`
)}`;

const LOCAL_KEYS = {
  config: 'suryapunj_karma_config',
  feed: 'suryapunj_karma_feed',
  videos: 'suryapunj_karma_videos',
  submissions: 'suryapunj_karma_submissions_2026_v2',
  payments: 'suryapunj_karma_payments',
  users: 'suryapunj_users',
  roleAssignments: 'suryapunj_role_assignments',
  honours: 'suryapunj_karma_honours_v1',
  likesPrefix: 'suryapunj_liked_profiles_',
  duplicateIndex: 'suryapunj_karma_dup_index_v1',
  duplicateSyncedIds: 'suryapunj_karma_dup_synced_ids_v1',
  profileUpdateLinks: 'suryapunj_karma_profile_update_links_v1',
};

export class DuplicateSubmissionError extends Error {
  percent: number;
  matchedStatus: ModerationStatus;
  matchedRefCode: string;
  matchedFieldsHi: string[];
  matchedFieldsEn: string[];

  constructor(hit: DuplicateCheckHit) {
    super(
      hit.status === 'approved'
        ? `यह जानकारी पहले से ही डायरेक्टरी में दर्ज एवं स्वीकृत है (${hit.percent}% मिलान • ${hit.refCode})।`
        : `यह जानकारी पहले से ही भरी हुई है और अभी एडमिन स्वीकृति (Pending) में है (${hit.percent}% मिलान • ${hit.refCode})।`
    );
    this.name = 'DuplicateSubmissionError';
    this.percent = hit.percent;
    this.matchedStatus = hit.status;
    this.matchedRefCode = hit.refCode;
    this.matchedFieldsHi = hit.matchedFieldsHi;
    this.matchedFieldsEn = hit.matchedFieldsEn;
  }
}

const SEED_CONFIG: AppKarmaConfig = {
  upiId: 'jayatusuryapunj@upi',
  upiName: 'Jayatu Surya Punj Sanstha, Shahpur',
  qrImageUrl: DEFAULT_QR_SVG,
  directoryFeeInr: 500,
  eventDateIso: '2026-12-13T08:00:00+05:30',
  venueHi: 'स्वास्तिक मंगल परिसर, महात्मा ज्योतिबा फुले चौक, शाहपुर, जिला- बुरहानपुर (म.प्र.) 450445',
  venueEn: 'Swastik Mangal Parisar, Mahatma Jyotiba Phule Chowk, Shahpur, Dist. Burhanpur (M.P.) 450445',
  helplineNumbers: ['9827391061', '9425085379', '9300142171'],
};

const SEED_FEED: KarmaFeedPost[] = [
  {
    id: 'seed-feed-1',
    titleHi: 'क्षत्रिय राजपूत एकता सम्मेलन — 13 दिसंबर 2026 (आमंत्रण)',
    titleEn: 'Kshatriya Rajput Ekta Sammelan — 13 Dec 2026 Invitation',
    bodyHi:
      'जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर एवं क्षत्रिय राजपूत एकता मंच, जिला- बुरहानपुर के संयुक्त तत्वावधान में मेधावी छात्र सम्मान, विवाह योग्य युवक-युवती परिचय सम्मेलन एवं समाज गौरव सम्मान समारोह का भव्य आयोजन 13 दिसंबर 2026 को शाहपुर में आयोजित किया जा रहा है। देश के विभिन्न राज्यों से पंजीयन आमंत्रित हैं।',
    bodyEn:
      'Organized jointly by Jayatu Surya Punj Sanstha, Shahpur & Kshatriya Rajput Ekta Manch, Burhanpur: Meritorious Student Awards (75%+ in 10th/12th), Matrimonial Parichay Sammelan, and Samaj Gaurav Honour on Sunday, 13 December 2026 at Swastik Mangal Parisar, Shahpur.',
    imageUrl: sammelanPoster,
    tag: 'event',
    location: 'स्वास्तिक मंगल परिसर, शाहपुर',
    pinned: true,
    authorName: 'महेश सिंह सूर्यकांत सिंह चौहान',
    createdAt: '2026-11-20T10:00:00+05:30',
    programId: 'sammelan-2026',
    programTitleHi: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
    programTitleEn: 'Kshatriya Rajput Ekta Sammelan 2026',
    eventDateIso: '2026-12-13T08:00:00+05:30',
    notifyEnabled: true,
  },
  {
    id: 'seed-story-1',
    titleHi: 'आमंत्रण स्टोरी — 13 दिसंबर 2026',
    titleEn: 'Invitation Story — 13 Dec 2026',
    bodyHi: 'स्वास्तिक मंगल परिसर, शाहपुर में सपरिवार पधारने का स्नेहभरा आमंत्रण।',
    bodyEn: 'Warm invitation to join with family at Swastik Mangal Parisar, Shahpur.',
    imageUrl: sammelanPoster,
    imageUrls: [sammelanPoster, sammelanFlyer],
    postFormat: 'story',
    aspectRatio: '4:5',
    tag: 'event',
    location: 'स्वास्तिक मंगल परिसर, शाहपुर',
    pinned: true,
    authorName: 'महेश सिंह चौहान',
    createdAt: '2026-12-09T10:00:00+05:30',
    programId: 'sammelan-2026',
    programTitleHi: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
    programTitleEn: 'Kshatriya Rajput Ekta Sammelan 2026',
    eventDateIso: '2026-12-13T08:00:00+05:30',
    notifyEnabled: true,
  },
  {
    id: 'seed-feed-2',
    titleHi: 'तैयारी बैठक एवं पंजीयन अभियान — बुरहानपुर व शाहपुर मंडल',
    titleEn: 'Preparation Meeting & Registration Drive — Burhanpur & Shahpur',
    bodyHi:
      'सम्मेलन की रूपरेखा, मंच व्यवस्था, अतिथि सत्कार एवं परिचय पुस्तिका/डिजिटल डायरेक्टरी के लिए प्रमुख कार्यकर्ताओं की बैठक संपन्न हुई। समाजजनों से अनुरोध है कि अधिक से अधिक युवक-युवतियों व मेधावी विद्यार्थियों का पंजीयन फॉर्म टैब से भरें।',
    bodyEn:
      'Key coordinators met to finalize stage setup, hospitality, and the digital matrimonial directory. Families are encouraged to submit profiles and meritorious student nominations via the Forms tab.',
    imageUrl: sammelanFlyer,
    tag: 'meeting',
    location: 'सूर्य निकेतन, शाहपुर',
    pinned: false,
    authorName: 'आयोजन समिति, शाहपुर',
    createdAt: '2026-11-25T16:30:00+05:30',
  },
  {
    id: 'seed-feed-3',
    titleHi: 'विवाह परिचय निर्देशिका 2026 — बायोडाटा, मेधावी छात्र एवं समाज गौरव नियम',
    titleEn: 'Vivah Parichay Nirdeshika 2026 — Registration & Honour Guidelines',
    bodyHi:
      '1) विवाह परिचय निर्देशिका: युवक-युवती का पूरा बायोडाटा (जन्मतिथि, कद, रंग, गोत्र, मामा का गोत्र, शिक्षा, व्यवसाय, मासिक आय व अभिभावक नंबर) पंजीयन फॉर्म से जमा करें। डिजिटल निर्देशिका में फ़ोटो एडिट मास्टर एडमिन द्वारा भी अद्यतन की जाती है।\n2) मेधावी छात्र सम्मान: कक्षा 10वीं व 12वीं में 75% या उससे अधिक अंक प्राप्त विद्यार्थियों की अंकसूची अपलोड करें।\n3) समाज गौरव सम्मान: समाज सेवा, शिक्षा, प्रशासन, कृषि व उद्यम में विशिष्ट योगदान देने वालों का नामांकन करें।',
    bodyEn:
      '1) Matrimonial Directory: Submit full biodata (DOB, height, complexion, gotra, mama gotra, education, occupation, income, guardian phone). Photos can also be added/updated cleanly by Master Admin.\n2) Meritorious Student Awards: Upload 10th/12th marksheet with 75%+ marks.\n3) Samaj Gaurav Honour: Nominate achievers in social service, education, administration, agriculture, or enterprise.',
    tag: 'announcement',
    location: 'स्वास्तिक मंगल परिसर, महात्मा ज्योतिबा फुले चौक, शाहपुर',
    pinned: true,
    authorName: 'जयतु सूर्य पुंज संस्था एवं क्षत्रिय राजपूत एकता मंच, बुरहानपुर',
    createdAt: '2026-11-29T11:00:00+05:30',
  },
];

const SEED_VIDEOS: KarmaVideo[] = [
  {
    id: 'seed-vid-1',
    title: 'क्षत्रिय राजपूत एकता सम्मेलन 2026 — आमंत्रण संदेश',
    description: 'महेश सिंह चौहान जी द्वारा समाजजनों को 13 दिसंबर 2026 के महासम्मेलन हेतु विशेष आमंत्रण।',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    sourceType: 'youtube',
    withEventFrame: true,
    uploadedByUid: 'official-admin',
    uploadedByName: 'संस्था आधिकारिक चैनल',
    uploaderRole: 'admin',
    status: 'approved',
    createdAt: '2026-11-22T09:00:00+05:30',
  },
  {
    id: 'seed-vid-2',
    title: 'शाहपुर मंडल कार्यकर्ता तैयारी संवाद (Pending Sample)',
    description: 'समाज के युवाओं द्वारा सम्मेलन प्रचार वीडियो क्लिप।',
    videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
    sourceType: 'upload',
    withEventFrame: true,
    uploadedByUid: 'demo-user-01',
    uploadedByName: 'राघवेंद्र सिंह राठौर',
    uploaderRole: 'user',
    status: 'pending',
    createdAt: '2026-11-28T11:20:00+05:30',
  },
];

const SEED_SUBMISSIONS: KarmaSubmission[] = [...SAMMELAN_DIRECTORY_2026];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

const LIVE_READ_TIMEOUT_MS = 6000;
const DEFAULT_PERSISTENT_TTL_MS = 15 * 60_000;

function readLiveSnapshot<T>(cacheKey: string, fallback: T): T {
  const entry = readSnapshotEntry<T>(cacheKey);
  return entry ? entry.value : fallback;
}

function hasLiveSnapshot(cacheKey: string): boolean {
  return readSnapshotEntry(cacheKey) !== null;
}

function writeLiveSnapshot<T>(cacheKey: string, value: T, fetchedAt = Date.now()): void {
  writeSnapshotEntry(cacheKey, value, fetchedAt);
}

function formatFirestoreWriteError(err: unknown): Error {
  if (isFirestoreQuotaError(err)) {
    return new Error(
      'Firestore सर्वर की दैनिक फ्री कोटा सीमा पूरी होने के कारण नया डेटा सर्वर पर सेव नहीं हो सका (डेटाबेस Google Firestore पर है, MilesWeb होस्टिंग पर नहीं; सीमा ~1:30 PM IST पर रीसेट होती है)। कृपया नीचे दिए बैकअप विकल्प से अपना डेटा कॉपी करके सुरक्षित रखें। (Quota limit exceeded)'
    );
  }
  return err instanceof Error ? err : new Error(String(err ?? 'Save failed'));
}

async function runFirestoreWrite<T>(op: () => Promise<T>): Promise<T> {
  try {
    return await op();
  } catch (err) {
    throw formatFirestoreWriteError(err);
  }
}

const memoryReadCache = new Map<string, { value: unknown; expiresAt: number }>();

function invalidateReadCache(prefix: string): void {
  for (const key of memoryReadCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryReadCache.delete(key);
    }
  }
  markSnapshotsStale([prefix]);
}

async function cachedFirestoreRead<T>(
  cacheKey: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  fallback: () => T,
  options?: { persistSnapshot?: boolean; persistentTtlMs?: number; forceRefresh?: boolean }
): Promise<T> {
  const now = Date.now();
  const forceRefresh = Boolean(options?.forceRefresh);
  const cached = memoryReadCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.value as T;
  }

  const persist = Boolean(options?.persistSnapshot);
  const persistentTtlMs = options?.persistentTtlMs ?? DEFAULT_PERSISTENT_TTL_MS;
  if (persist && !forceRefresh) {
    const persistentEntry = readSnapshotEntry<T>(cacheKey);
    if (isSnapshotFresh(persistentEntry, persistentTtlMs, now)) {
      memoryReadCache.set(cacheKey, {
        value: persistentEntry!.value,
        expiresAt: persistentEntry!.fetchedAt + ttlMs,
      });
      return persistentEntry!.value;
    }
  }

  const canFastTimeout = Boolean(cached) || (persist && hasLiveSnapshot(cacheKey));

  try {
    const fetchPromise = fetcher();
    const value = canFastTimeout
      ? await Promise.race([
          fetchPromise,
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('firestore-read-timeout')), LIVE_READ_TIMEOUT_MS)
          ),
        ])
      : await fetchPromise;

    memoryReadCache.set(cacheKey, { value, expiresAt: Date.now() + ttlMs });
    if (persist) {
      writeLiveSnapshot(cacheKey, value);
    }
    return value;
  } catch (err) {
    if (
      isFirestoreRecoverableReadError(err) ||
      (err instanceof Error && err.message === 'firestore-read-timeout')
    ) {
      if (cached) return cached.value as T;
      return fallback();
    }
    throw err;
  }
}

function optimisticallyUpsertSubmissionSnapshots(submission: KarmaSubmission): void {
  const adminList = readLiveSnapshot<KarmaSubmission[]>('submissions:admin', []);
  if (adminList.length > 0 || hasLiveSnapshot('submissions:admin')) {
    writeLiveSnapshot('submissions:admin', applyOptimisticSubmissionUpsert(adminList, submission), 0);
  }
  const userKey = `submissions:user:${submission.submittedByUid}`;
  const userList = readLiveSnapshot<KarmaSubmission[]>(userKey, []);
  writeLiveSnapshot(userKey, applyOptimisticSubmissionUpsert(userList, submission), 0);

  if (submission.formType === 'matrimonial') {
    const dirAll = readLiveSnapshot<KarmaSubmission[]>('directory:all', []);
    if (dirAll.length > 0 || hasLiveSnapshot('directory:all')) {
      writeLiveSnapshot('directory:all', applyOptimisticSubmissionUpsert(dirAll, submission), 0);
    }
    if (submission.status === 'approved') {
      const dirApproved = readLiveSnapshot<KarmaSubmission[]>('directory:approved', []);
      if (dirApproved.length > 0 || hasLiveSnapshot('directory:approved')) {
        writeLiveSnapshot('directory:approved', applyOptimisticSubmissionUpsert(dirApproved, submission), 0);
      }
    }
  }
}

function optimisticallyPatchSubmissionSnapshots(docId: string, patch: Partial<KarmaSubmission>): void {
  for (const key of ['submissions:admin', 'directory:all', 'directory:approved']) {
    if (hasLiveSnapshot(key)) {
      const current = readLiveSnapshot<KarmaSubmission[]>(key, []);
      writeLiveSnapshot(key, applyOptimisticSubmissionPatch(current, docId, patch), 0);
    }
  }
}

function optimisticallyUpsertPaymentSnapshots(payment: KarmaPayment): void {
  const userKey = `payments:user:${payment.uid}`;
  const userList = readLiveSnapshot<KarmaPayment[]>(userKey, []);
  writeLiveSnapshot(userKey, applyOptimisticPaymentUpsert(userList, payment), 0);

  if (hasLiveSnapshot('payments:admin')) {
    const adminList = readLiveSnapshot<KarmaPayment[]>('payments:admin', []);
    writeLiveSnapshot('payments:admin', applyOptimisticPaymentUpsert(adminList, payment), 0);
  }
}

let activeOutboxFlush: Promise<{ synced: number; remaining: number; lastError?: string }> | null = null;

export async function flushPendingOutbox(): Promise<{
  synced: number;
  remaining: number;
  lastError?: string;
}> {
  if (!isFirebaseConfigured || !db) {
    return { synced: 0, remaining: getPendingOutboxCount() };
  }
  if (activeOutboxFlush) {
    return activeOutboxFlush;
  }

  const firestore = db;
  activeOutboxFlush = (async () => {
    const queue = getPendingOutbox();
    let synced = 0;
    let lastError: string | undefined;

    for (const op of queue) {
      try {
        if (op.type === 'create_submission') {
          const { id: _tempId, pendingSync: _pending, createdAt: _createdAt, ...rest } = op.submission;
          const cleanPayload = stripUndefined({
            ...rest,
            createdAt: serverTimestamp(),
          });
          await addDoc(collection(firestore, 'karmaSubmissions'), cleanPayload);
        } else if (op.type === 'update_matrimonial') {
          await updateDoc(
            doc(firestore, 'karmaSubmissions', op.docId),
            stripUndefined({
              matrimonial: op.matrimonial,
              ...(op.status ? { status: op.status } : {}),
              ...(op.adminNote !== undefined ? { adminNote: op.adminNote } : {}),
            })
          );
        } else if (op.type === 'moderate_submission') {
          await updateDoc(doc(firestore, 'karmaSubmissions', op.docId), {
            status: op.status,
            ...(op.adminNote ? { adminNote: op.adminNote } : {}),
          });
        } else if (op.type === 'submit_payment') {
          const { id: _tempId, pendingSync: _pending, createdAt: _createdAt, reviewedAt: _rev, ...rest } =
            op.payment;
          await addDoc(
            collection(firestore, 'karmaPayments'),
            stripUndefined({
              ...rest,
              createdAt: serverTimestamp(),
            })
          );
        }
        removeOutboxItem(op.id);
        synced++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err ?? 'Sync failed');
        updateOutboxItemError(op.id, msg);
        lastError = msg;
        if (isFirestoreRecoverableReadError(err)) {
          break;
        }
      }
    }

    if (synced > 0) {
      invalidateReadCache('submissions:');
      invalidateReadCache('directory:');
      invalidateReadCache('payments:');
    }

    return {
      synced,
      remaining: getPendingOutboxCount(),
      lastError,
    };
  })().finally(() => {
    activeOutboxFlush = null;
  });

  return activeOutboxFlush;
}

export async function compressImageToDataUrl(file: File, maxLen = 330_000): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
  if (rawUrl.length <= maxLen && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(rawUrl)) {
    return rawUrl;
  }

  return await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1080;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.68, 0.52, 0.38]) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= maxLen) {
          resolve(dataUrl);
          return;
        }
      }
      resolve(canvas.toDataURL('image/jpeg', 0.3));
    };
    img.onerror = () => reject(new Error('Invalid image file'));
    img.src = rawUrl;
  });
}

export async function fileToUploadUrl(file: File, storagePath: string): Promise<string> {
  if (isFirebaseConfigured && hasStorageBucket && storage) {
    try {
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, {
        contentType: file.type || 'application/octet-stream',
      });
      return await getDownloadURL(storageRef);
    } catch (err) {
      if (file.type.startsWith('image/')) {
        return await compressImageToDataUrl(file);
      }
      throw err;
    }
  }
  if (file.type.startsWith('image/')) {
    return await compressImageToDataUrl(file);
  }
  if (file.size < 2 * 1024 * 1024) {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }
  return URL.createObjectURL(file);
}

export async function uploadPublicOrUserRegistrationMedia(
  file: File,
  storagePath?: string
): Promise<string> {
  if (auth?.currentUser && isFirebaseConfigured && hasStorageBucket && storage && storagePath) {
    try {
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, {
        contentType: file.type || 'image/jpeg',
      });
      return await getDownloadURL(storageRef);
    } catch (err) {
      if (file.type.startsWith('image/')) {
        return await compressImageToDataUrl(file);
      }
      throw err;
    }
  }
  if (file.type.startsWith('image/')) {
    return await compressImageToDataUrl(file);
  }
  throw new Error('Only image files are supported for registration media uploads.');
}

// --- Config ---
export async function getKarmaConfig(): Promise<AppKarmaConfig> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'config:karma',
      5 * 60_000,
      async () => {
        const snap = await getDoc(doc(firestore, 'appConfig', 'karma'));
        if (snap.exists()) {
          const data = snap.data() as Partial<AppKarmaConfig>;
          const merged = { ...SEED_CONFIG, ...data };
          writeLocal(LOCAL_KEYS.config, merged);
          return merged;
        }
        return readLocal(LOCAL_KEYS.config, SEED_CONFIG);
      },
      () => readLiveSnapshot<AppKarmaConfig>('config:karma', readLocal(LOCAL_KEYS.config, SEED_CONFIG)),
      { persistSnapshot: true, persistentTtlMs: 30 * 60_000 }
    );
  }
  return readLocal(LOCAL_KEYS.config, SEED_CONFIG);
}

export async function updateKarmaConfig(partial: Partial<AppKarmaConfig>): Promise<AppKarmaConfig> {
  const current = await getKarmaConfig();
  const next = { ...current, ...partial };
  if (isFirebaseConfigured && db) {
    const payload = stripUndefined({
      upiId: next.upiId,
      upiName: next.upiName,
      qrImageUrl: next.qrImageUrl && /^(https?:\/\/|data:image\/(jpeg|jpg|png|webp);base64,)/i.test(next.qrImageUrl)
        ? next.qrImageUrl
        : undefined,
      directoryFeeInr: next.directoryFeeInr,
      eventDateIso: next.eventDateIso,
      venueHi: next.venueHi,
      venueEn: next.venueEn,
      helplineNumbers: next.helplineNumbers,
      updatedAt: serverTimestamp(),
    });
    await runFirestoreWrite(() => setDoc(doc(db!, 'appConfig', 'karma'), payload, { merge: true }));
    invalidateReadCache('config:');
    writeLocal(LOCAL_KEYS.config, next);
    return next;
  }
  writeLocal(LOCAL_KEYS.config, next);
  return next;
}

// --- Feed Posts ---
export async function listKarmaFeed(): Promise<KarmaFeedPost[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'feed:all',
      2 * 60_000,
      async () => {
        const q = query(collection(firestore, 'karmaFeed'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        return sortKarmaFeedPosts(
          snap.docs.map((d) => mapFeedDoc(d.id, d.data() as Record<string, unknown>))
        );
      },
      () =>
        sortKarmaFeedPosts(
          readLiveSnapshot<KarmaFeedPost[]>('feed:all', readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED))
        ),
      { persistSnapshot: true, persistentTtlMs: 15 * 60_000 }
    );
  }
  const posts = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
  return sortKarmaFeedPosts(posts);
}

export async function createKarmaFeedPost(post: Omit<KarmaFeedPost, 'id' | 'createdAt'>): Promise<KarmaFeedPost> {
  const createdAt = new Date().toISOString();
  const clampedUrls = clampFeedImages(post.imageUrls, post.imageUrl);
  const normalizedPost: Omit<KarmaFeedPost, 'id' | 'createdAt'> = {
    ...post,
    imageUrl: clampedUrls[0] || post.imageUrl || undefined,
    imageUrls: clampedUrls.length > 0 ? clampedUrls : undefined,
    videoUrl: post.videoUrl || undefined,
    location: post.location || undefined,
    pinned: Boolean(post.pinned),
  };
  if (isFirebaseConfigured && db) {
    const firestore = db;
    const payload = stripUndefined({
      ...normalizedPost,
      createdAt: serverTimestamp(),
    });
    let docId: string;
    try {
      const docRef = await runFirestoreWrite(() => addDoc(collection(firestore, 'karmaFeed'), payload));
      docId = docRef.id;
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'permission-denied' || msg.includes('permission') || msg.includes('insufficient')) {
        // Fallback to legacy 11-field schema so unpublished Firestore rules still accept the post
        const fallbackTitle =
          normalizedPost.titleHi.trim() ||
          (normalizedPost.postFormat === 'library' ? 'कार्यक्रम फ़ोटो लाइब्रेरी' : 'सम्मेलन अपडेट');
        const fallbackBody =
          normalizedPost.bodyHi.trim() ||
          (normalizedPost.postFormat === 'library' ? 'कार्यक्रम फ़ोटो एल्बम' : fallbackTitle);
        const legacyPayload = stripUndefined({
          titleHi: fallbackTitle.slice(0, 200),
          titleEn: (normalizedPost.titleEn.trim() || fallbackTitle).slice(0, 200),
          bodyHi: fallbackBody.slice(0, 5000),
          bodyEn: encodeLegacyFeedBody(
            normalizedPost.bodyEn.trim() || fallbackBody,
            normalizedPost
          ).slice(0, 5000),
          imageUrl: normalizedPost.imageUrl,
          drawableKey: normalizedPost.drawableKey,
          tag: normalizedPost.tag,
          location: normalizedPost.location?.slice(0, 200),
          pinned: Boolean(normalizedPost.pinned),
          authorName: normalizedPost.authorName.slice(0, 100),
          createdAt: serverTimestamp(),
        });
        const docRef = await runFirestoreWrite(() =>
          addDoc(collection(firestore, 'karmaFeed'), legacyPayload)
        );
        docId = docRef.id;
      } else {
        throw err;
      }
    }
    invalidateReadCache('feed:');
    const created: KarmaFeedPost = { id: docId, ...normalizedPost, createdAt };
    const existing = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
    writeLocal(LOCAL_KEYS.feed, [created, ...existing.filter((p) => p.id !== docId)]);
    return created;
  }
  const list = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
  const item: KarmaFeedPost = { id: `feed-${Date.now()}`, ...normalizedPost, createdAt };
  writeLocal(LOCAL_KEYS.feed, [item, ...list]);
  return item;
}

export async function deleteKarmaFeedPost(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    await runFirestoreWrite(() => deleteDoc(doc(firestore, 'karmaFeed', id)));
    invalidateReadCache('feed:');
    return;
  }
  const list = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
  writeLocal(
    LOCAL_KEYS.feed,
    list.filter((p) => p.id !== id)
  );
}

export async function toggleKarmaFeedPostPin(id: string, pinned: boolean): Promise<void> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    await runFirestoreWrite(() => updateDoc(doc(firestore, 'karmaFeed', id), { pinned }));
    invalidateReadCache('feed:');
    return;
  }
  const list = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
  writeLocal(
    LOCAL_KEYS.feed,
    list.map((p) => (p.id === id ? { ...p, pinned } : p))
  );
}
export async function listKarmaVideos(includeAllForAdmin = false, currentUid?: string): Promise<KarmaVideo[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    const cacheKey = `videos:${includeAllForAdmin ? 'admin' : currentUid || 'public'}`;
    return cachedFirestoreRead(
      cacheKey,
      2 * 60_000,
      async () => {
        if (includeAllForAdmin) {
          const snap = await getDocs(query(collection(firestore, 'karmaVideos'), orderBy('createdAt', 'desc')));
          return snap.docs.map((d) => mapWithCreatedAt<KarmaVideo>(d.id, d.data() as Record<string, unknown>));
        }
        const approvedQuery = query(
          collection(firestore, 'karmaVideos'),
          where('status', '==', 'approved'),
          orderBy('createdAt', 'desc')
        );
        const approvedSnap = await getDocs(approvedQuery);
        const map = new Map<string, KarmaVideo>();
        for (const d of approvedSnap.docs) {
          map.set(d.id, mapWithCreatedAt<KarmaVideo>(d.id, d.data() as Record<string, unknown>));
        }
        if (currentUid) {
          const ownQuery = query(collection(firestore, 'karmaVideos'), where('uploadedByUid', '==', currentUid));
          const ownSnap = await getDocs(ownQuery);
          for (const d of ownSnap.docs) {
            map.set(d.id, mapWithCreatedAt<KarmaVideo>(d.id, d.data() as Record<string, unknown>));
          }
        }
        return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      () => {
        const sorted = [...SEED_VIDEOS].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return includeAllForAdmin
          ? sorted
          : sorted.filter((v) => v.status === 'approved' || (currentUid && v.uploadedByUid === currentUid));
      }
    );
  }
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (includeAllForAdmin) return sorted;
  return sorted.filter((v) => v.status === 'approved' || (currentUid && v.uploadedByUid === currentUid));
}

export async function submitKarmaVideo(
  video: Omit<KarmaVideo, 'id' | 'createdAt' | 'status'> & { status?: ModerationStatus }
): Promise<KarmaVideo> {
  const createdAt = new Date().toISOString();
  const status: ModerationStatus = video.status || (video.uploaderRole !== 'user' ? 'approved' : 'pending');
  if (isFirebaseConfigured && db) {
    const firestore = db;
    const payload = stripUndefined({
      ...video,
      status,
      createdAt: serverTimestamp(),
    });
    try {
      const docRef = await runFirestoreWrite(() => addDoc(collection(firestore, 'karmaVideos'), payload));
      invalidateReadCache('videos:');
      return { id: docRef.id, ...video, status, createdAt };
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'permission-denied' || msg.includes('permission') || msg.includes('insufficient')) {
        const legacyVideoPayload = stripUndefined({
          title: video.title.slice(0, 200),
          description: video.description.slice(0, 2000),
          videoUrl: video.videoUrl,
          sourceType: video.sourceType,
          withEventFrame: Boolean(video.withEventFrame),
          uploadedByUid: video.uploadedByUid,
          uploadedByName: video.uploadedByName.slice(0, 100),
          uploaderRole: video.uploaderRole,
          status,
          createdAt: serverTimestamp(),
        });
        const docRef = await runFirestoreWrite(() =>
          addDoc(collection(firestore, 'karmaVideos'), legacyVideoPayload)
        );
        invalidateReadCache('videos:');
        return { id: docRef.id, ...video, status, createdAt };
      }
      throw err;
    }
  }
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  const item: KarmaVideo = { id: `vid-${Date.now()}`, ...video, status, createdAt };
  writeLocal(LOCAL_KEYS.videos, [item, ...list]);
  return item;
}

export async function moderateKarmaVideo(id: string, status: ModerationStatus): Promise<void> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    await runFirestoreWrite(() => updateDoc(doc(firestore, 'karmaVideos', id), { status }));
    invalidateReadCache('videos:');
    return;
  }
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  writeLocal(
    LOCAL_KEYS.videos,
    list.map((v) => (v.id === id ? { ...v, status } : v))
  );
}

export async function deleteKarmaVideo(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    await runFirestoreWrite(() => deleteDoc(doc(firestore, 'karmaVideos', id)));
    invalidateReadCache('videos:');
    return;
  }
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  writeLocal(
    LOCAL_KEYS.videos,
    list.filter((v) => v.id !== id)
  );
}

// --- Submissions (Enquiry / Matrimonial / Meritorious Student / Samaj Gaurav) ---
function readLocalDuplicateIndex(): DuplicateFingerprintDoc[] {
  return readLocal<DuplicateFingerprintDoc[]>(LOCAL_KEYS.duplicateIndex, []);
}

function upsertLocalDuplicateIndex(entry: DuplicateFingerprintDoc): void {
  const existing = readLocalDuplicateIndex().filter((item) => item.submissionId !== entry.submissionId);
  writeLocal(LOCAL_KEYS.duplicateIndex, [entry, ...existing].slice(0, 800));
}

function removeLocalDuplicateIndex(submissionId: string): void {
  const existing = readLocalDuplicateIndex();
  writeLocal(
    LOCAL_KEYS.duplicateIndex,
    existing.filter((item) => item.submissionId !== submissionId)
  );
}

function collectLocalSubmissionPool(): KarmaSubmission[] {
  const byId = new Map<string, KarmaSubmission>();
  const addItems = (items: KarmaSubmission[]) => {
    for (const item of items) {
      if (!item || item.status === 'rejected') continue;
      if (parseRecycledAdminNote(item.adminNote).isRecycled) continue;
      byId.set(item.id, item);
    }
  };
  addItems(SAMMELAN_DIRECTORY_2026);
  addItems(readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS));
  addItems(readLiveSnapshot<KarmaSubmission[]>('directory:approved', []));
  addItems(readLiveSnapshot<KarmaSubmission[]>('directory:all', []));
  addItems(readLiveSnapshot<KarmaSubmission[]>('submissions:admin', []));
  for (const op of getPendingOutbox()) {
    if (op.type === 'create_submission' && op.submission) {
      addItems([op.submission]);
    }
  }
  return Array.from(byId.values());
}

async function findDuplicateSubmission(
  candidate: Omit<KarmaSubmission, 'id' | 'refCode' | 'status' | 'createdAt'>,
  candidateFp: DuplicateFingerprintDoc
): Promise<DuplicateCheckHit | null> {
  // 1. Check all local/cached/seed submissions
  const localPool = collectLocalSubmissionPool();
  const poolHit = checkSubmissionAgainstPool(candidate, localPool, 60);
  if (poolHit) return poolHit;

  // 2. Check locally stored privacy-safe fingerprint cache
  let bestFpHit: DuplicateCheckHit | null = null;
  for (const existingFp of readLocalDuplicateIndex()) {
    if (existingFp.status === 'rejected' || existingFp.formType !== candidate.formType) continue;
    const cmp = compareDuplicateFingerprints(candidateFp, existingFp);
    if (cmp.percent >= 60 && (!bestFpHit || cmp.percent > bestFpHit.percent)) {
      bestFpHit = {
        existingId: existingFp.submissionId,
        refCode: existingFp.refCode,
        status: existingFp.status,
        percent: cmp.percent,
        matchedFieldsHi: cmp.matchedFieldsHi,
        matchedFieldsEn: cmp.matchedFieldsEn,
      };
    }
  }
  if (bestFpHit) return bestFpHit;

  // 3. Query privacy-safe karmaDuplicateIndex in Firestore (single-field array index, works without composite index)
  if (isFirebaseConfigured && db && candidateFp.lookupKeys.length > 0) {
    try {
      const q = query(
        collection(db, 'karmaDuplicateIndex'),
        where('lookupKeys', 'array-contains-any', candidateFp.lookupKeys.slice(0, 10))
      );
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        const existingFp = d.data() as DuplicateFingerprintDoc;
        if (existingFp.status === 'rejected') continue;
        const cmp = compareDuplicateFingerprints(candidateFp, existingFp);
        if (cmp.percent >= 60 && (!bestFpHit || cmp.percent > bestFpHit.percent)) {
          bestFpHit = {
            existingId: existingFp.submissionId || d.id,
            refCode: existingFp.refCode,
            status: existingFp.status,
            percent: cmp.percent,
            matchedFieldsHi: cmp.matchedFieldsHi,
            matchedFieldsEn: cmp.matchedFieldsEn,
          };
        }
      }
    } catch {
      // Non-blocking fallback if offline or rules not yet deployed
    }
  }

  return bestFpHit;
}

export async function syncDuplicateIndexForSubmissions(submissions: KarmaSubmission[]): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  let syncedIds: Set<string>;
  try {
    const raw = localStorage.getItem(LOCAL_KEYS.duplicateSyncedIds);
    syncedIds = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    syncedIds = new Set<string>();
  }

  const pendingToSync = submissions
    .filter(
      (s) =>
        s.id &&
        !s.pendingSync &&
        !s.id.startsWith('seed-') &&
        !syncedIds.has(s.id) &&
        s.status !== 'rejected' &&
        !parseRecycledAdminNote(s.adminNote).isRecycled
    )
    .slice(0, 25);

  if (pendingToSync.length === 0) return;

  for (const sub of pendingToSync) {
    try {
      const fp = await buildDuplicateFingerprint(sub);
      await setDoc(doc(db, 'karmaDuplicateIndex', sub.id), stripUndefined({ ...fp } as Record<string, unknown>));
      upsertLocalDuplicateIndex(fp);
      syncedIds.add(sub.id);
    } catch {
      break;
    }
  }

  try {
    localStorage.setItem(LOCAL_KEYS.duplicateSyncedIds, JSON.stringify(Array.from(syncedIds).slice(-1000)));
  } catch {
    // ignore storage quota errors
  }
}

export async function submitKarmaForm(
  payload: Omit<KarmaSubmission, 'id' | 'refCode' | 'status' | 'createdAt'>,
  options?: { initialStatus?: ModerationStatus; skipDuplicateCheck?: boolean }
): Promise<KarmaSubmission> {
  const createdAt = new Date().toISOString();
  const prefix =
    payload.formType === 'matrimonial'
      ? 'JSP-MAT'
      : payload.formType === 'meritorious_student'
        ? 'JSP-EDU'
        : payload.formType === 'samaj_gaurav'
          ? 'JSP-GRV'
          : 'JSP-ENQ';
  const refCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  const status: ModerationStatus = options?.initialStatus || 'pending';

  const normalizedPayload = payload.matrimonial
    ? {
        ...payload,
        matrimonial: {
          ...payload.matrimonial,
          candidateName:
            formatCandidateDisplayName(payload.matrimonial.candidateName) ||
            payload.matrimonial.candidateName.trim(),
          fatherName: formatFatherDisplayName(payload.matrimonial.fatherName),
        },
      }
    : payload;

  const candidateFp = await buildDuplicateFingerprint({
    id: `cand-${Date.now()}`,
    refCode,
    status,
    createdAt,
    ...normalizedPayload,
  });

  if (!options?.skipDuplicateCheck) {
    const dupHit = await findDuplicateSubmission(normalizedPayload, candidateFp);
    if (dupHit) {
      throw new DuplicateSubmissionError(dupHit);
    }
  }

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const cleanPayload = stripUndefined({
      ...normalizedPayload,
      refCode,
      status,
      createdAt: serverTimestamp(),
    });
    try {
      const docRef = await addDoc(collection(firestore, 'karmaSubmissions'), cleanPayload);
      const savedFp: DuplicateFingerprintDoc = { ...candidateFp, submissionId: docRef.id };
      upsertLocalDuplicateIndex(savedFp);
      void setDoc(doc(firestore, 'karmaDuplicateIndex', docRef.id), stripUndefined({ ...savedFp } as Record<string, unknown>)).catch(() => undefined);
      invalidateReadCache('submissions:');
      invalidateReadCache('directory:');
      const created: KarmaSubmission = { id: docRef.id, ...normalizedPayload, refCode, status, createdAt };
      optimisticallyUpsertSubmissionSnapshots(created);
      return created;
    } catch (err) {
      if (isFirestoreRecoverableReadError(err)) {
        const tempId = `pending-sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const pendingRecord: KarmaSubmission = {
          id: tempId,
          ...normalizedPayload,
          refCode,
          status,
          createdAt,
          pendingSync: true,
        };
        upsertLocalDuplicateIndex({ ...candidateFp, submissionId: tempId });
        enqueueOutboxItem({
          id: `op-${tempId}`,
          type: 'create_submission',
          createdAt,
          tempId,
          submission: pendingRecord,
        });
        optimisticallyUpsertSubmissionSnapshots(pendingRecord);
        invalidateReadCache('submissions:');
        invalidateReadCache('directory:');
        return pendingRecord;
      }
      throw formatFirestoreWriteError(err);
    }
  }
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  const item: KarmaSubmission = { id: `sub-${Date.now()}`, ...normalizedPayload, refCode, status, createdAt };
  writeLocal(LOCAL_KEYS.submissions, [item, ...list]);
  upsertLocalDuplicateIndex({ ...candidateFp, submissionId: item.id });
  return item;
}

export async function deleteKarmaSubmission(id: string): Promise<void> {
  removeLocalDuplicateIndex(id);
  if (isFirebaseConfigured && db) {
    const firestore = db;
    await runFirestoreWrite(() => deleteDoc(doc(firestore, 'karmaSubmissions', id)));
    void deleteDoc(doc(firestore, 'karmaDuplicateIndex', id)).catch(() => undefined);
    invalidateReadCache('submissions:');
    invalidateReadCache('directory:');
    return;
  }
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  writeLocal(
    LOCAL_KEYS.submissions,
    list.filter((s) => s.id !== id)
  );
}

export async function listUserSubmissions(uid: string, forceRefresh = false): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      `submissions:user:${uid}`,
      60_000,
      async () => {
        const q = query(collection(firestore, 'karmaSubmissions'), where('submittedByUid', '==', uid));
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      () => readLiveSnapshot<KarmaSubmission[]>(`submissions:user:${uid}`, []),
      { persistSnapshot: true, persistentTtlMs: 10 * 60_000, forceRefresh }
    );
  }
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  return list.filter((s) => s.submittedByUid === uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllSubmissionsForAdmin(forceRefresh = false): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'submissions:admin',
      60_000,
      async () => {
        const q = query(collection(firestore, 'karmaSubmissions'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>));
      },
      () =>
        readLiveSnapshot<KarmaSubmission[]>(
          'submissions:admin',
          [...SEED_SUBMISSIONS].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        ),
      { persistSnapshot: true, persistentTtlMs: 15 * 60_000, forceRefresh }
    );
  }
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

function compareSerialNumbers(a: KarmaSubmission, b: KarmaSubmission): number {
  const sa = Number.parseInt(a.matrimonial?.serialNo || '', 10);
  const sb = Number.parseInt(b.matrimonial?.serialNo || '', 10);
  const hasA = Number.isFinite(sa);
  const hasB = Number.isFinite(sb);
  if (hasA && hasB && sa !== sb) return sa - sb;
  if (hasA && !hasB) return -1;
  if (!hasA && hasB) return 1;
  return b.createdAt.localeCompare(a.createdAt);
}

export async function listApprovedMatrimonialDirectory(forceRefresh = false): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'directory:approved',
      2 * 60_000,
      async () => {
        const q = query(
          collection(firestore, 'karmaSubmissions'),
          where('formType', '==', 'matrimonial'),
          where('status', '==', 'approved'),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>))
          .sort(compareSerialNumbers);
      },
      () =>
        readLiveSnapshot<KarmaSubmission[]>(
          'directory:approved',
          SEED_SUBMISSIONS.filter((s) => s.formType === 'matrimonial' && s.status === 'approved').sort(
            compareSerialNumbers
          )
        ).map(normalizeSubmissionRecord),
      { persistSnapshot: true, persistentTtlMs: 15 * 60_000, forceRefresh }
    );
  }
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS)
    .map(normalizeSubmissionRecord)
    .filter((s) => s.formType === 'matrimonial' && s.status === 'approved')
    .sort(compareSerialNumbers);
}

export async function listDirectorySubmissions(
  includeUnapproved: boolean,
  forceRefresh = false
): Promise<KarmaSubmission[]> {
  if (!includeUnapproved) {
    return listApprovedMatrimonialDirectory(forceRefresh);
  }
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'directory:all',
      2 * 60_000,
      async () => {
        const q = query(
          collection(firestore, 'karmaSubmissions'),
          where('formType', '==', 'matrimonial'),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>))
          .sort(compareSerialNumbers);
      },
      () =>
        readLiveSnapshot<KarmaSubmission[]>(
          'directory:all',
          SEED_SUBMISSIONS.filter((s) => s.formType === 'matrimonial').sort(compareSerialNumbers)
        ).map(normalizeSubmissionRecord),
      { persistSnapshot: true, persistentTtlMs: 15 * 60_000, forceRefresh }
    );
  }
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS)
    .map(normalizeSubmissionRecord)
    .filter((s) => s.formType === 'matrimonial')
    .sort(compareSerialNumbers);
}

export async function listApprovedHonoursSubmissions(): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'honours:approved',
      2 * 60_000,
      async () => {
        try {
          const q = query(collection(firestore, 'karmaSubmissions'), orderBy('createdAt', 'desc'));
          const snap = await getDocs(q);
          return snap.docs
            .map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>))
            .filter(
              (s) =>
                s.status === 'approved' &&
                (s.formType === 'meritorious_student' || s.formType === 'samaj_gaurav')
            );
        } catch {
          return [];
        }
      },
      () => []
    );
  }
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS).filter(
    (s) =>
      s.status === 'approved' &&
      (s.formType === 'meritorious_student' || s.formType === 'samaj_gaurav')
  );
}

export async function moderateSubmission(id: string, status: ModerationStatus, adminNote?: string): Promise<void> {
  const indexStatus: ModerationStatus =
    parseRecycledAdminNote(adminNote).isRecycled ? 'rejected' : status;
  if (isFirebaseConfigured && db) {
    const firestore = db;
    try {
      await updateDoc(doc(firestore, 'karmaSubmissions', id), { status, ...(adminNote ? { adminNote } : {}) });
      void updateDoc(doc(firestore, 'karmaDuplicateIndex', id), { status: indexStatus }).catch(() => undefined);
      invalidateReadCache('submissions:');
      invalidateReadCache('directory:');
      optimisticallyPatchSubmissionSnapshots(id, { status, ...(adminNote ? { adminNote } : {}), pendingSync: false });
      return;
    } catch (err) {
      if (isFirestoreRecoverableReadError(err)) {
        enqueueOutboxItem({
          id: `op-mod-${id}-${Date.now()}`,
          type: 'moderate_submission',
          createdAt: new Date().toISOString(),
          docId: id,
          status,
          adminNote,
        });
        optimisticallyPatchSubmissionSnapshots(id, { status, ...(adminNote ? { adminNote } : {}) });
        invalidateReadCache('submissions:');
        invalidateReadCache('directory:');
        return;
      }
      throw formatFirestoreWriteError(err);
    }
  }
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  writeLocal(
    LOCAL_KEYS.submissions,
    list.map((s) => (s.id === id ? { ...s, status, adminNote } : s))
  );
}

export async function updateMatrimonialEntryByAdmin(
  id: string,
  matrimonial: MatrimonialDetails,
  status?: ModerationStatus,
  adminNote?: string
): Promise<void> {
  const cleanedGallery = mergeUpdatedPhotosWithPrimary(
    [matrimonial.photoUrl || '', ...(Array.isArray(matrimonial.galleryUrls) ? matrimonial.galleryUrls : [])],
    0
  );
  const cleanedMatrimonial = stripUndefined({
    ...matrimonial,
    candidateName: formatCandidateDisplayName(matrimonial.candidateName) || matrimonial.candidateName?.trim() || NOT_AVAILABLE_TEXT,
    fatherName: formatFatherDisplayName(matrimonial.fatherName),
    motherName: matrimonial.motherName?.trim() || NOT_AVAILABLE_TEXT,
    dobOrAge: matrimonial.dobOrAge?.trim() || NOT_AVAILABLE_TEXT,
    height: matrimonial.height?.trim() || NOT_AVAILABLE_TEXT,
    education: matrimonial.education?.trim() || NOT_AVAILABLE_TEXT,
    gotraOrKul: matrimonial.gotraOrKul?.trim() || NOT_AVAILABLE_TEXT,
    occupation: matrimonial.occupation?.trim() || NOT_AVAILABLE_TEXT,
    cityState: matrimonial.cityState?.trim() || NOT_AVAILABLE_TEXT,
    contactPhone: normalizeMaxTwoPhones(matrimonial.contactPhone) || NOT_AVAILABLE_TEXT,
    about: stripLegacySheetSerialAbout(matrimonial.about),
    photoUrl: cleanedGallery.primaryPhotoUrl || matrimonial.photoUrl || undefined,
    galleryUrls: cleanedGallery.galleryUrls.length > 0 ? cleanedGallery.galleryUrls : undefined,
  });
  if (isFirebaseConfigured && db) {
    const firestore = db;
    const matPayload = cleanedMatrimonial as unknown as MatrimonialDetails;
    try {
      const targetRef = doc(firestore, 'karmaSubmissions', id);
      try {
        await updateDoc(
          targetRef,
          stripUndefined({
            matrimonial: cleanedMatrimonial,
            ...(status ? { status } : {}),
            ...(adminNote !== undefined ? { adminNote } : {}),
          })
        );
      } catch (updateErr) {
        const errCode = (updateErr as { code?: string })?.code || '';
        if (errCode === 'not-found') {
          const seedFallback = SEED_SUBMISSIONS.find((s) => s.id === id);
          await setDoc(
            targetRef,
            stripUndefined({
              refCode: seedFallback?.refCode || `JSP-MAT-${id.slice(-4).toUpperCase()}`,
              formType: 'matrimonial',
              submittedByUid: seedFallback?.submittedByUid || auth?.currentUser?.uid || 'admin-seed-sync',
              submittedByEmail:
                seedFallback?.submittedByEmail || auth?.currentUser?.email?.toLowerCase() || 'suryapunj.official@gmail.com',
              submittedByName: seedFallback?.submittedByName || auth?.currentUser?.displayName || 'Master Admin',
              status: status || seedFallback?.status || 'approved',
              ...(adminNote !== undefined && adminNote !== '' ? { adminNote } : {}),
              createdAt: serverTimestamp(),
              matrimonial: cleanedMatrimonial,
            })
          );
        } else {
          throw updateErr;
        }
      }
      invalidateReadCache('submissions:');
      invalidateReadCache('directory:');
      optimisticallyPatchSubmissionSnapshots(id, {
        matrimonial: matPayload,
        ...(status ? { status } : {}),
        ...(adminNote !== undefined ? { adminNote } : {}),
        pendingSync: false,
      });
      return;
    } catch (err) {
      if (isFirestoreRecoverableReadError(err)) {
        enqueueOutboxItem({
          id: `op-edit-${id}-${Date.now()}`,
          type: 'update_matrimonial',
          createdAt: new Date().toISOString(),
          docId: id,
          matrimonial: matPayload,
          status,
          adminNote,
        });
        optimisticallyPatchSubmissionSnapshots(id, {
          matrimonial: matPayload,
          ...(status ? { status } : {}),
          ...(adminNote !== undefined ? { adminNote } : {}),
        });
        invalidateReadCache('submissions:');
        invalidateReadCache('directory:');
        return;
      }
      throw formatFirestoreWriteError(err);
    }
  }
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  writeLocal(
    LOCAL_KEYS.submissions,
    list.map((s) =>
      s.id === id
        ? {
            ...s,
            matrimonial: { ...cleanedMatrimonial },
            ...(status ? { status } : {}),
            ...(adminNote !== undefined ? { adminNote } : {}),
          }
        : s
    )
  );
}

export async function importMatrimonialEntriesBatch(
  entries: MatrimonialDetails[],
  importedBy: { uid: string; email: string; displayName: string },
  startingSerial = 1
): Promise<KarmaSubmission[]> {
  const now = Date.now();
  const dedupedInputs: MatrimonialDetails[] = [];
  for (const entry of entries) {
    if (!dedupedInputs.some((existing) => isSameMatrimonialIdentity(existing, entry))) {
      dedupedInputs.push(entry);
    }
  }

  let existingMatrimonials: Partial<MatrimonialDetails>[] = [];
  if (isFirebaseConfigured && db) {
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'karmaSubmissions'), where('formType', '==', 'matrimonial'))
      );
      existingMatrimonials = existingSnap.docs
        .map((d) => d.data().matrimonial as Partial<MatrimonialDetails> | undefined)
        .filter((m): m is Partial<MatrimonialDetails> => Boolean(m));
    } catch (err) {
      if (!isFirestoreRecoverableReadError(err)) throw err;
      existingMatrimonials = readLiveSnapshot<KarmaSubmission[]>('directory:all', SEED_SUBMISSIONS)
        .filter((s) => s.formType === 'matrimonial' && s.matrimonial)
        .map((s) => s.matrimonial as Partial<MatrimonialDetails>);
    }
  } else {
    existingMatrimonials = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS)
      .filter((s) => s.formType === 'matrimonial' && s.matrimonial)
      .map((s) => s.matrimonial as Partial<MatrimonialDetails>);
  }

  const filteredInputs = dedupedInputs.filter(
    (entry) => !existingMatrimonials.some((existing) => isSameMatrimonialIdentity(existing, entry))
  );

  const createdRecords: KarmaSubmission[] = filteredInputs.map((entry, idx) => {
    const serialNo =
      entry.serialNo?.trim() || String(startingSerial + idx).padStart(2, '0');
    const refCode = `JSP-MAT-${String(2000 + idx).padStart(4, '0')}`;
    const normalized: MatrimonialDetails = {
      ...entry,
      serialNo,
      candidateName: formatCandidateDisplayName(entry.candidateName) || entry.candidateName.trim(),
      fatherName: formatFatherDisplayName(entry.fatherName),
      motherName: entry.motherName?.trim() || NOT_AVAILABLE_TEXT,
      photoUrl: entry.photoUrl?.trim() || undefined,
    };
    return {
      id: `excel-mat-${now}-${idx}`,
      refCode,
      formType: 'matrimonial',
      submittedByUid: importedBy.uid,
      submittedByEmail: importedBy.email,
      submittedByName: importedBy.displayName,
      status: 'approved',
      createdAt: new Date(now + idx).toISOString(),
      matrimonial: normalized,
    };
  });

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const batch = writeBatch(firestore);
    createdRecords.forEach((rec) => {
      const refDoc = doc(collection(firestore, 'karmaSubmissions'));
      batch.set(
        refDoc,
        stripUndefined({
          refCode: rec.refCode,
          formType: rec.formType,
          submittedByUid: rec.submittedByUid,
          submittedByEmail: rec.submittedByEmail,
          submittedByName: rec.submittedByName,
          status: rec.status,
          createdAt: serverTimestamp(),
          matrimonial: stripUndefined(rec.matrimonial as unknown as Record<string, unknown>),
        })
      );
      rec.id = refDoc.id;
    });
    await runFirestoreWrite(() => batch.commit());
    invalidateReadCache('submissions:');
    invalidateReadCache('directory:');
    return createdRecords;
  }

  const existing = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  writeLocal(LOCAL_KEYS.submissions, [...createdRecords, ...existing]);
  return createdRecords;
}

export { isSameMatrimonialIdentity };

export async function syncDirectoryDatasetToFirestore(
  syncedBy: {
    uid: string;
    email: string;
    displayName: string;
  },
  options?: { refreshExisting?: boolean }
): Promise<{ createdCount: number; updatedCount: number; skippedCount: number; total: number }> {
  const refreshExisting = Boolean(options?.refreshExisting);
  if (!isFirebaseConfigured || !db) {
    const existing = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
    const byId = new Map(existing.map((s) => [s.id, s]));
    const nextList = [...existing];
    let createdCount = 0;
    let updatedCount = 0;

    for (const rec of SAMMELAN_DIRECTORY_2026) {
      const cur =
        byId.get(rec.id) ||
        nextList.find(
          (item) =>
            item.formType === 'matrimonial' &&
            isSameMatrimonialIdentity(item.matrimonial, rec.matrimonial)
        );
      if (!cur) {
        nextList.push(rec);
        createdCount++;
      } else if (refreshExisting && rec.matrimonial) {
        const curPhoto = cur.matrimonial?.photoUrl?.trim();
        const keepCustom =
          Boolean(curPhoto) &&
          (/^https?:\/\//i.test(curPhoto!) || /^data:image\//i.test(curPhoto!));
        const merged: MatrimonialDetails = {
          ...cur.matrimonial,
          ...rec.matrimonial,
          photoUrl: keepCustom ? curPhoto : rec.matrimonial.photoUrl,
        };
        const idx = nextList.findIndex((s) => s.id === cur.id);
        if (idx >= 0) nextList[idx] = { ...cur, matrimonial: merged };
        updatedCount++;
      }
    }
    writeLocal(LOCAL_KEYS.submissions, nextList);
    return {
      createdCount,
      updatedCount,
      skippedCount: SAMMELAN_DIRECTORY_2026.length - createdCount - updatedCount,
      total: SAMMELAN_DIRECTORY_2026.length,
    };
  }

  const firestore = db;
  let existingById = new Map<string, Record<string, unknown>>();
  let existingRefs = new Set<string>();
  let existingDocsList: { id: string; data: Record<string, unknown> }[] = [];

  try {
    const existingSnap = await getDocs(
      query(collection(firestore, 'karmaSubmissions'), where('formType', '==', 'matrimonial'))
    );
    existingById = new Map(
      existingSnap.docs.map((d) => [d.id, d.data() as Record<string, unknown>])
    );
    existingRefs = new Set(existingSnap.docs.map((d) => String(d.data().refCode || '')));
    existingDocsList = existingSnap.docs.map((d) => ({
      id: d.id,
      data: d.data() as Record<string, unknown>,
    }));
  } catch (err) {
    if (!isFirestoreRecoverableReadError(err)) throw formatFirestoreWriteError(err);
    const cachedList = readLiveSnapshot<KarmaSubmission[]>('directory:all', SEED_SUBMISSIONS);
    existingById = new Map(
      cachedList.map((d) => [d.id, d as unknown as Record<string, unknown>])
    );
    existingRefs = new Set(cachedList.map((d) => d.refCode || ''));
    existingDocsList = cachedList.map((d) => ({
      id: d.id,
      data: d as unknown as Record<string, unknown>,
    }));
  }

  const toWrite: {
    docId: string;
    rec: KarmaSubmission;
    mode: 'create' | 'update';
    existingPhoto?: string;
  }[] = [];
  for (const entry of SAMMELAN_DIRECTORY_2026) {
    const existingDoc = existingById.get(entry.id);
    const matchedManualDoc =
      !existingDoc && !existingRefs.has(entry.refCode)
        ? existingDocsList.find((docItem) =>
            isSameMatrimonialIdentity(
              docItem.data.matrimonial as Partial<MatrimonialDetails> | undefined,
              entry.matrimonial
            )
          )
        : undefined;

    if (!existingDoc && !existingRefs.has(entry.refCode) && !matchedManualDoc) {
      toWrite.push({ docId: entry.id, rec: entry, mode: 'create' });
    } else if ((existingDoc || matchedManualDoc) && refreshExisting && entry.matrimonial) {
      const targetDocId = existingDoc ? entry.id : matchedManualDoc!.id;
      const targetData = existingDoc || matchedManualDoc!.data;
      const prevMat = targetData.matrimonial as Record<string, unknown> | undefined;
      const existingPhoto =
        typeof prevMat?.photoUrl === 'string' ? prevMat.photoUrl.trim() : undefined;
      toWrite.push({ docId: targetDocId, rec: entry, mode: 'update', existingPhoto });
    }
  }

  const normalizedEmail = syncedBy.email.trim().toLowerCase();
  const normalizedName = syncedBy.displayName.trim().slice(0, 100) || 'Master Admin';
  let createdCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < toWrite.length; i += 40) {
    const chunk = toWrite.slice(i, i + 40);
    const batch = writeBatch(firestore);
    for (const item of chunk) {
      const refDoc = doc(collection(firestore, 'karmaSubmissions'), item.docId);
      if (item.mode === 'create') {
        batch.set(
          refDoc,
          stripUndefined({
            refCode: item.rec.refCode,
            formType: 'matrimonial',
            submittedByUid: syncedBy.uid,
            submittedByEmail: normalizedEmail,
            submittedByName: normalizedName,
            status: item.rec.status,
            ...(item.rec.adminNote ? { adminNote: item.rec.adminNote } : {}),
            createdAt: serverTimestamp(),
            matrimonial: stripUndefined(item.rec.matrimonial as unknown as Record<string, unknown>),
          })
        );
        createdCount++;
      } else {
        const keepCustom =
          Boolean(item.existingPhoto) &&
          (/^https?:\/\//i.test(item.existingPhoto!) || /^data:image\//i.test(item.existingPhoto!));
        const mergedPhoto = keepCustom ? item.existingPhoto : item.rec.matrimonial?.photoUrl;
        batch.update(refDoc, {
          matrimonial: stripUndefined({
            ...(item.rec.matrimonial as unknown as Record<string, unknown>),
            photoUrl: mergedPhoto,
          }),
        });
        updatedCount++;
      }
    }
    await runFirestoreWrite(() => batch.commit());
  }

  invalidateReadCache('submissions:');
  invalidateReadCache('directory:');
  return {
    createdCount,
    updatedCount,
    skippedCount: SAMMELAN_DIRECTORY_2026.length - createdCount - updatedCount,
    total: SAMMELAN_DIRECTORY_2026.length,
  };
}

let sessionSheetAboutCleanupDone = false;

/**
 * Scrubs legacy "शीट क्रमांक (S.NO): XX" lines out of stored Firestore matrimonial.about
 * fields so every existing user's profile and magic update link renders blank unless
 * custom family notes exist.
 */
export async function cleanLegacySheetAboutInFirestore(): Promise<number> {
  if (sessionSheetAboutCleanupDone || !isFirebaseConfigured || !db) return 0;
  sessionSheetAboutCleanupDone = true;
  const firestore = db;
  try {
    const snap = await getDocs(
      query(collection(firestore, 'karmaSubmissions'), where('formType', '==', 'matrimonial'))
    );
    const dirtyDocs = snap.docs.filter((d) => {
      const mat = d.data()?.matrimonial as Record<string, unknown> | undefined;
      if (!mat || typeof mat.about !== 'string') return false;
      const cleaned = stripLegacySheetSerialAbout(mat.about);
      return cleaned !== mat.about;
    });
    if (dirtyDocs.length === 0) return 0;
    let updated = 0;
    for (let i = 0; i < dirtyDocs.length; i += 40) {
      const chunk = dirtyDocs.slice(i, i + 40);
      const batch = writeBatch(firestore);
      for (const d of chunk) {
        const mat = (d.data().matrimonial as Record<string, unknown>) || {};
        const cleaned = stripLegacySheetSerialAbout(String(mat.about || ''));
        const nextMat = { ...mat };
        if (cleaned) nextMat.about = cleaned;
        else delete nextMat.about;
        batch.update(d.ref, { matrimonial: stripUndefined(nextMat) });
        updated++;
      }
      await runFirestoreWrite(() => batch.commit());
    }
    invalidateReadCache('submissions:');
    invalidateReadCache('directory:');
    return updated;
  } catch {
    return 0;
  }
}

// --- QR Payments ---
export async function submitKarmaPayment(
  payload: Omit<KarmaPayment, 'id' | 'status' | 'createdAt'>
): Promise<KarmaPayment> {
  const createdAt = new Date().toISOString();
  const status: ModerationStatus = 'pending';
  if (isFirebaseConfigured && db) {
    const firestore = db;
    const cleanPayload = stripUndefined({
      ...payload,
      status,
      createdAt: serverTimestamp(),
    });
    try {
      const docRef = await addDoc(collection(firestore, 'karmaPayments'), cleanPayload);
      invalidateReadCache('payments:');
      const created: KarmaPayment = { id: docRef.id, ...payload, status, createdAt };
      optimisticallyUpsertPaymentSnapshots(created);
      return created;
    } catch (err) {
      if (isFirestoreRecoverableReadError(err)) {
        const tempId = `pending-pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const pendingPayment: KarmaPayment = {
          id: tempId,
          ...payload,
          status,
          createdAt,
          pendingSync: true,
        };
        enqueueOutboxItem({
          id: `op-${tempId}`,
          type: 'submit_payment',
          createdAt,
          tempId,
          payment: pendingPayment,
        });
        optimisticallyUpsertPaymentSnapshots(pendingPayment);
        invalidateReadCache('payments:');
        return pendingPayment;
      }
      throw formatFirestoreWriteError(err);
    }
  }
  const list = readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, []);
  const item: KarmaPayment = { id: `pay-${Date.now()}`, ...payload, status, createdAt };
  writeLocal(LOCAL_KEYS.payments, [item, ...list]);
  return item;
}

export async function listUserPayments(uid: string): Promise<KarmaPayment[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      `payments:user:${uid}`,
      60_000,
      async () => {
        const q = query(collection(firestore, 'karmaPayments'), where('uid', '==', uid));
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              ...mapWithCreatedAt<KarmaPayment>(d.id, raw),
              reviewedAt: raw.reviewedAt ? toIsoString(raw.reviewedAt) : undefined,
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      () => readLiveSnapshot<KarmaPayment[]>(`payments:user:${uid}`, []),
      { persistSnapshot: true, persistentTtlMs: 5 * 60_000 }
    );
  }
  return readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, [])
    .filter((p) => p.uid === uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllPaymentsForAdmin(): Promise<KarmaPayment[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'payments:admin',
      60_000,
      async () => {
        const q = query(collection(firestore, 'karmaPayments'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const raw = d.data() as Record<string, unknown>;
          return {
            ...mapWithCreatedAt<KarmaPayment>(d.id, raw),
            reviewedAt: raw.reviewedAt ? toIsoString(raw.reviewedAt) : undefined,
          };
        });
      },
      () => readLiveSnapshot<KarmaPayment[]>('payments:admin', []),
      { persistSnapshot: true, persistentTtlMs: 5 * 60_000 }
    );
  }
  return readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function verifyKarmaPayment(
  payment: KarmaPayment,
  status: 'approved' | 'rejected',
  adminNote?: string
): Promise<void> {
  const reviewedAt = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'karmaPayments', payment.id), {
      status,
      reviewedAt: serverTimestamp(),
      ...(adminNote ? { adminNote } : {}),
    });
    if (status === 'approved') {
      batch.update(doc(db, 'users', payment.uid), { karmaDirectoryPaid: true });
    }
    await runFirestoreWrite(() => batch.commit());
    invalidateReadCache('payments:');
    return;
  }

  const list = readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, []);
  writeLocal(
    LOCAL_KEYS.payments,
    list.map((p) => (p.id === payment.id ? { ...p, status, reviewedAt, adminNote } : p))
  );

  if (status === 'approved') {
    const users = readLocal<Record<string, UserProfile>>(LOCAL_KEYS.users, {});
    if (users[payment.uid]) {
      users[payment.uid].karmaDirectoryPaid = true;
      writeLocal(LOCAL_KEYS.users, users);
    }
    // Also update current demo user session cache if matching
    const activeRaw = localStorage.getItem('suryapunj_demo_user');
    if (activeRaw) {
      const active = JSON.parse(activeRaw) as UserProfile;
      if (active.uid === payment.uid) {
        active.karmaDirectoryPaid = true;
        localStorage.setItem('suryapunj_demo_user', JSON.stringify(active));
      }
    }
  }
}

// --- Master Admin Role Assignments ---
export async function listRoleAssignments(): Promise<AdminRoleAssignment[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'roles:all',
      2 * 60_000,
      async () => {
        const snap = await getDocs(collection(firestore, 'roleAssignments'));
        return snap.docs.map((d) => {
          const raw = d.data() as Record<string, unknown>;
          return {
            email: String(raw.email || d.id),
            role: (raw.role as UserRole) || 'user',
            assignedSegments: Array.isArray(raw.assignedSegments) ? (raw.assignedSegments as string[]) : [],
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
      },
      () => readLiveSnapshot<AdminRoleAssignment[]>('roles:all', []),
      { persistSnapshot: true, persistentTtlMs: 15 * 60_000 }
    );
  }
  return readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
}

export async function saveRoleAssignment(email: string, role: UserRole, assignedSegments: string[]): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const assignment: AdminRoleAssignment = {
    email: normalized,
    role,
    assignedSegments,
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    const firestore = db;
    await runFirestoreWrite(() =>
      setDoc(doc(firestore, 'roleAssignments', normalized), {
        email: normalized,
        role,
        assignedSegments,
        updatedAt: serverTimestamp(),
      })
    );
    // Also update existing user doc if already registered
    const q = query(collection(firestore, 'users'), where('email', '==', normalized));
    const snap = await getDocs(q);
    for (const u of snap.docs) {
      await runFirestoreWrite(() => updateDoc(u.ref, { role, assignedSegments }));
    }
    invalidateReadCache('roles:');
    return;
  }

  const list = readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
  const filtered = list.filter((a) => a.email !== normalized);
  writeLocal(LOCAL_KEYS.roleAssignments, [assignment, ...filtered]);
}

export async function deleteRoleAssignment(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (isFirebaseConfigured && db) {
    const firestore = db;
    await runFirestoreWrite(() => deleteDoc(doc(firestore, 'roleAssignments', normalized)));
    const q = query(collection(firestore, 'users'), where('email', '==', normalized));
    const snap = await getDocs(q);
    for (const u of snap.docs) {
      await runFirestoreWrite(() => updateDoc(u.ref, { role: 'user', assignedSegments: [] }));
    }
    invalidateReadCache('roles:');
    return;
  }

  const list = readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
  writeLocal(
    LOCAL_KEYS.roleAssignments,
    list.filter((a) => a.email !== normalized)
  );
}

// --- Master Admin Honours Overrides & Multi-Year CRUD (2026, 2027, 2028...) ---
export async function listKarmaHonours(): Promise<KarmaHonourRecord[]> {
  if (isFirebaseConfigured && db) {
    const firestore = db;
    return cachedFirestoreRead(
      'honours:overrides',
      2 * 60_000,
      async () => {
        try {
          const snap = await getDocs(collection(firestore, 'karmaHonours'));
          const rows = snap.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              ...(raw as unknown as Omit<KarmaHonourRecord, 'id'>),
              id: d.id,
              updatedAt: toIsoString(raw.updatedAt),
            };
          });
          writeLocal(LOCAL_KEYS.honours, rows);
          return rows;
        } catch {
          return readLocal<KarmaHonourRecord[]>(LOCAL_KEYS.honours, []);
        }
      },
      () => readLocal<KarmaHonourRecord[]>(LOCAL_KEYS.honours, [])
    );
  }
  return readLocal<KarmaHonourRecord[]>(LOCAL_KEYS.honours, []);
}

export async function upsertKarmaHonourByMaster(
  record: Omit<KarmaHonourRecord, 'updatedAt'>
): Promise<KarmaHonourRecord> {
  const nowIso = new Date().toISOString();
  const saved: KarmaHonourRecord = {
    ...record,
    galleryUrls: (record.galleryUrls || []).slice(0, 5),
    updatedAt: nowIso,
  };

  if (isFirebaseConfigured && db) {
    const firestore = db;
    try {
      const { id: docId, ...docFields } = saved;
      const payload = stripUndefined({
        ...docFields,
        updatedAt: serverTimestamp(),
      });
      await runFirestoreWrite(() => setDoc(doc(firestore, 'karmaHonours', docId), payload, { merge: true }));
      invalidateReadCache('honours:');
    } catch {
      // Also persist locally so Master Admin edits never get lost if rules/offline fail
    }
  }

  const localList = readLocal<KarmaHonourRecord[]>(LOCAL_KEYS.honours, []);
  const nextList = [saved, ...localList.filter((item) => item.id !== saved.id)];
  writeLocal(LOCAL_KEYS.honours, nextList);
  return saved;
}

export async function deleteKarmaHonourByMaster(
  record: KarmaHonourRecord,
  isSeededCard: boolean
): Promise<void> {
  if (isSeededCard) {
    await upsertKarmaHonourByMaster({ ...record, deleted: true });
    return;
  }
  if (isFirebaseConfigured && db) {
    const firestore = db;
    try {
      await runFirestoreWrite(() => deleteDoc(doc(firestore, 'karmaHonours', record.id)));
      invalidateReadCache('honours:');
    } catch {
      // Ignore permission/offline error and remove locally
    }
  }
  const localList = readLocal<KarmaHonourRecord[]>(LOCAL_KEYS.honours, []);
  writeLocal(
    LOCAL_KEYS.honours,
    localList.filter((item) => item.id !== record.id)
  );
}

// --- User Liked / Saved Matrimonial Profiles ---
export async function getUserLikedProfileIds(uid?: string | null): Promise<string[]> {
  if (!uid) return [];
  const localKey = `${LOCAL_KEYS.likesPrefix}${uid}`;
  const localIds = readLocal<string[]>(localKey, []);
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        const data = snap.data() as { likedProfileIds?: unknown };
        if (Array.isArray(data.likedProfileIds)) {
          const remoteIds = data.likedProfileIds.map(String);
          writeLocal(localKey, remoteIds);
          return remoteIds;
        }
      }
    } catch {
      // Fall back to local cache
    }
  }
  return localIds;
}

export async function toggleUserLikedProfile(
  uid: string,
  profileId: string
): Promise<string[]> {
  const localKey = `${LOCAL_KEYS.likesPrefix}${uid}`;
  const current = readLocal<string[]>(localKey, []);
  const exists = current.includes(profileId);
  const next = exists ? current.filter((id) => id !== profileId) : [profileId, ...current].slice(0, 500);
  writeLocal(localKey, next);

  if (isFirebaseConfigured && db) {
    try {
      await runFirestoreWrite(() => updateDoc(doc(db!, 'users', uid), { likedProfileIds: next }));
    } catch {
      // Local persistence already succeeded; safe fallback if offline or rules pending
    }
  }
  return next;
}

// --- Candidate Self-Update Magic Links (2-open expiry, zero Google login) ---
function sanitizeMatrimonialForRuleValidation(mat: MatrimonialDetails): MatrimonialDetails {
  const merged = mergeUpdatedPhotosWithPrimary(
    [mat.photoUrl || '', ...(Array.isArray(mat.galleryUrls) ? mat.galleryUrls : [])],
    0
  );
  const normalizePhotoPath = (p?: string) => {
    const v = (p || '').trim();
    if (!v) return undefined;
    if (v.startsWith('/directory-photos/')) return v.slice(1);
    return v;
  };
  const galleryCleaned = merged.galleryUrls
    .map((u) => normalizePhotoPath(u))
    .filter((u): u is string => Boolean(u))
    .slice(0, PROFILE_UPDATE_MAX_PHOTOS);

  return stripUndefined({
    serialNo: mat.serialNo?.trim() || undefined,
    submittedByRelation: mat.submittedByRelation || 'father',
    gender: mat.gender === 'bride' ? 'bride' : 'groom',
    candidateName: (mat.candidateName || NOT_AVAILABLE_TEXT).trim().slice(0, 120) || NOT_AVAILABLE_TEXT,
    dobOrAge: (mat.dobOrAge || NOT_AVAILABLE_TEXT).trim().slice(0, 80) || NOT_AVAILABLE_TEXT,
    height: (mat.height || '').trim().slice(0, 40),
    complexion: mat.complexion?.trim() ? mat.complexion.trim().slice(0, 60) : undefined,
    education: (mat.education || NOT_AVAILABLE_TEXT).trim().slice(0, 200) || NOT_AVAILABLE_TEXT,
    occupation: (mat.occupation || NOT_AVAILABLE_TEXT).trim().slice(0, 200) || NOT_AVAILABLE_TEXT,
    gotraOrKul: (mat.gotraOrKul || NOT_AVAILABLE_TEXT).trim().slice(0, 120) || NOT_AVAILABLE_TEXT,
    mamaGotra: mat.mamaGotra?.trim() ? mat.mamaGotra.trim().slice(0, 100) : undefined,
    monthlyIncome: mat.monthlyIncome?.trim() ? mat.monthlyIncome.trim().slice(0, 80) : undefined,
    fatherName: (mat.fatherName || NOT_AVAILABLE_TEXT).trim().slice(0, 120) || NOT_AVAILABLE_TEXT,
    motherName: (mat.motherName || '').trim().slice(0, 100),
    cityState: (mat.cityState || NOT_AVAILABLE_TEXT).trim().slice(0, 150) || NOT_AVAILABLE_TEXT,
    state: mat.state?.trim() ? mat.state.trim().slice(0, 80) : undefined,
    district: mat.district?.trim() ? mat.district.trim().slice(0, 100) : undefined,
    contactPhone: (mat.contactPhone || NOT_AVAILABLE_TEXT).trim().slice(0, 60) || NOT_AVAILABLE_TEXT,
    about: (() => {
      const cleaned = stripLegacySheetSerialAbout(mat.about);
      return cleaned ? cleaned.slice(0, 2000) : undefined;
    })(),
    photoUrl: normalizePhotoPath(merged.primaryPhotoUrl),
    galleryUrls: galleryCleaned.length > 0 ? galleryCleaned : undefined,
  }) as unknown as MatrimonialDetails;
}

export async function createProfileUpdateLink(
  submission: KarmaSubmission,
  createdBy: { uid: string; displayName: string },
  preGeneratedToken?: string
): Promise<KarmaProfileUpdateLink> {
  if (!submission.matrimonial) {
    throw new Error('Only matrimonial profiles support update links.');
  }
  const token = (preGeneratedToken || '').trim() || generateUpdateToken(24);
  const createdAt = new Date().toISOString();
  const snapshot = sanitizeMatrimonialForRuleValidation(submission.matrimonial);
  const linkRecord: KarmaProfileUpdateLink = {
    id: token,
    token,
    submissionId: submission.id,
    refCode: submission.refCode,
    maxOpens: PROFILE_UPDATE_MAX_OPENS,
    openCount: 0,
    status: 'active',
    candidateSnapshot: snapshot,
    createdAt,
    createdByUid: createdBy.uid || 'admin',
    createdByName: (createdBy.displayName || 'Admin').slice(0, 120),
  };

  const localList = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []);
  writeLocal(LOCAL_KEYS.profileUpdateLinks, [linkRecord, ...localList].slice(0, 300));

  if (isFirebaseConfigured && db) {
    try {
      await runFirestoreWrite(() =>
        setDoc(
          doc(db!, 'karmaProfileUpdateLinks', token),
          stripUndefined({
            token,
            submissionId: submission.id,
            refCode: submission.refCode,
            maxOpens: PROFILE_UPDATE_MAX_OPENS,
            openCount: 0,
            status: 'active',
            candidateSnapshot: snapshot,
            createdAt: serverTimestamp(),
            createdByUid: linkRecord.createdByUid,
            createdByName: linkRecord.createdByName,
          })
        )
      );
    } catch (err) {
      // Surface write errors cleanly only if Firebase was expected to succeed for signed-in admins
      if (!isFirestoreRecoverableReadError(err)) {
        throw formatFirestoreWriteError(err);
      }
    }
  }
  return linkRecord;
}

export type OpenProfileUpdateLinkResult =
  | { state: 'active'; link: KarmaProfileUpdateLink }
  | { state: 'already_submitted'; link: KarmaProfileUpdateLink }
  | { state: 'expired'; link?: KarmaProfileUpdateLink }
  | { state: 'not_found' };

const recentLinkConsumeCache = new Map<
  string,
  { timestampMs: number; result: OpenProfileUpdateLinkResult }
>();

export async function openAndConsumeProfileUpdateLink(
  token: string
): Promise<OpenProfileUpdateLinkResult> {
  const cleanToken = (token || '').trim();
  if (cleanToken.length < 20) return { state: 'not_found' };

  const cached = recentLinkConsumeCache.get(cleanToken);
  if (cached && Date.now() - cached.timestampMs < 1500) {
    return cached.result;
  }

  const recordConsumeResult = (res: OpenProfileUpdateLinkResult): OpenProfileUpdateLinkResult => {
    recentLinkConsumeCache.set(cleanToken, { timestampMs: Date.now(), result: res });
    return res;
  };

  if (isFirebaseConfigured && db) {
    try {
      const refDoc = doc(db, 'karmaProfileUpdateLinks', cleanToken);
      const snap = await getDoc(refDoc);
      if (snap.exists()) {
        const raw = mapWithCreatedAt<KarmaProfileUpdateLink>(
          snap.id,
          snap.data() as Record<string, unknown>
        );
        const maxOpens = Math.max(1, Number(raw.maxOpens || PROFILE_UPDATE_MAX_OPENS));
        const usedOpens = Math.max(0, Number(raw.openCount || 0));

        if (raw.status === 'expired' || raw.status === 'rejected' || usedOpens >= maxOpens) {
          return recordConsumeResult({ state: 'expired', link: raw });
        }
        if (raw.status === 'submitted' || raw.status === 'approved') {
          return recordConsumeResult({ state: 'already_submitted', link: raw });
        }

        const nextOpenCount = usedOpens + 1;
        await updateDoc(refDoc, {
          openCount: nextOpenCount,
          lastOpenedAt: serverTimestamp(),
        });
        const updatedLink: KarmaProfileUpdateLink = {
          ...raw,
          openCount: nextOpenCount,
          lastOpenedAt: new Date().toISOString(),
        };
        const localList = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []);
        writeLocal(
          LOCAL_KEYS.profileUpdateLinks,
          [updatedLink, ...localList.filter((item) => item.token !== cleanToken)].slice(0, 300)
        );
        return recordConsumeResult({ state: 'active', link: updatedLink });
      }
    } catch (err) {
      if (!isFirestoreRecoverableReadError(err)) {
        // Fall back to local cache if permission or offline
      }
    }
  }

  const localList = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []);
  const found = localList.find((item) => item.token === cleanToken || item.id === cleanToken);
  if (!found) return { state: 'not_found' };

  const maxOpens = Math.max(1, Number(found.maxOpens || PROFILE_UPDATE_MAX_OPENS));
  const usedOpens = Math.max(0, Number(found.openCount || 0));

  if (found.status === 'expired' || found.status === 'rejected' || usedOpens >= maxOpens) {
    return recordConsumeResult({ state: 'expired', link: found });
  }
  if (found.status === 'submitted' || found.status === 'approved') {
    return recordConsumeResult({ state: 'already_submitted', link: found });
  }

  const nextOpenCount = usedOpens + 1;
  const updatedLocal: KarmaProfileUpdateLink = {
    ...found,
    openCount: nextOpenCount,
    lastOpenedAt: new Date().toISOString(),
  };
  writeLocal(
    LOCAL_KEYS.profileUpdateLinks,
    localList.map((item) => (item.token === cleanToken ? updatedLocal : item))
  );
  return recordConsumeResult({ state: 'active', link: updatedLocal });
}

export async function submitCandidateProfileUpdate(params: {
  token: string;
  updatedMatrimonial: MatrimonialDetails;
  submittedPhotoUrls: string[];
  selectedPrimaryPhotoIndex: number;
  changeNote?: string;
}): Promise<KarmaProfileUpdateLink> {
  const cleanToken = params.token.trim();
  const merged = mergeUpdatedPhotosWithPrimary(
    params.submittedPhotoUrls,
    params.selectedPrimaryPhotoIndex
  );
  const sanitizedMat = sanitizeMatrimonialForRuleValidation({
    ...params.updatedMatrimonial,
    photoUrl: merged.primaryPhotoUrl || params.updatedMatrimonial.photoUrl,
    galleryUrls: merged.galleryUrls,
  });
  const submittedAt = new Date().toISOString();
  const cleanChangeNote = params.changeNote?.trim().slice(0, 2000) || '';
  const safePrimaryIdx = Math.max(
    0,
    Math.min(2, Number.isInteger(params.selectedPrimaryPhotoIndex) ? params.selectedPrimaryPhotoIndex : 0)
  );

  if (isFirebaseConfigured && db) {
    const refDoc = doc(db, 'karmaProfileUpdateLinks', cleanToken);
    try {
      await updateDoc(
        refDoc,
        stripUndefined({
          status: 'submitted',
          updatedMatrimonial: sanitizedMat,
          submittedPhotoUrls: merged.galleryUrls,
          selectedPrimaryPhotoIndex: safePrimaryIdx,
          changeNote: cleanChangeNote,
          submittedAt: serverTimestamp(),
        })
      );
      const snap = await getDoc(refDoc);
      if (snap.exists()) {
        const updated = mapWithCreatedAt<KarmaProfileUpdateLink>(
          snap.id,
          snap.data() as Record<string, unknown>
        );
        recentLinkConsumeCache.delete(cleanToken);
        const localList = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []);
        writeLocal(
          LOCAL_KEYS.profileUpdateLinks,
          [updated, ...localList.filter((item) => item.token !== cleanToken)].slice(0, 300)
        );
        return updated;
      }
    } catch (err) {
      if (!isFirestoreRecoverableReadError(err)) {
        throw formatFirestoreWriteError(err);
      }
    }
  }

  const localList = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []);
  const target = localList.find((item) => item.token === cleanToken || item.id === cleanToken);
  if (!target) {
    throw new Error('Update link not found or expired.');
  }
  const updatedLocal: KarmaProfileUpdateLink = {
    ...target,
    status: 'submitted',
    updatedMatrimonial: sanitizedMat,
    submittedPhotoUrls: merged.galleryUrls,
    selectedPrimaryPhotoIndex: safePrimaryIdx,
    changeNote: cleanChangeNote,
    submittedAt,
  };
  recentLinkConsumeCache.delete(cleanToken);
  writeLocal(
    LOCAL_KEYS.profileUpdateLinks,
    localList.map((item) => (item.token === cleanToken ? updatedLocal : item))
  );
  return updatedLocal;
}

export async function listActiveProfileUpdateLinks(): Promise<KarmaProfileUpdateLink[]> {
  const localActive = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []).filter(
    (item) => item.status === 'active' && !isUpdateLinkExpired(item)
  );
  if (isFirebaseConfigured && db) {
    try {
      const q = query(
        collection(db, 'karmaProfileUpdateLinks'),
        where('status', '==', 'active')
      );
      const snap = await getDocs(q);
      const remoteList = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const mapped = mapWithCreatedAt<KarmaProfileUpdateLink>(d.id, data);
          return {
            ...mapped,
            lastOpenedAt: data.lastOpenedAt ? toIsoString(data.lastOpenedAt) : undefined,
          };
        })
        .filter((item) => !isUpdateLinkExpired(item))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const nonActiveLocal = readLocal<KarmaProfileUpdateLink[]>(
        LOCAL_KEYS.profileUpdateLinks,
        []
      ).filter((item) => item.status !== 'active' || isUpdateLinkExpired(item));
      writeLocal(
        LOCAL_KEYS.profileUpdateLinks,
        [...remoteList, ...nonActiveLocal].slice(0, 300)
      );
      return remoteList;
    } catch {
      // Fallback to localStorage cache
    }
  }
  return localActive.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getProfileUpdateLinkStatusForSubmission(
  submissionId: string
): Promise<{ activeLink: KarmaProfileUpdateLink | null; latestLink: KarmaProfileUpdateLink | null }> {
  const localMatches = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, [])
    .filter((item) => item.submissionId === submissionId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (isFirebaseConfigured && db) {
    try {
      const q = query(
        collection(db, 'karmaProfileUpdateLinks'),
        where('submissionId', '==', submissionId)
      );
      const snap = await getDocs(q);
      const remoteMatches = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const mapped = mapWithCreatedAt<KarmaProfileUpdateLink>(d.id, data);
          return {
            ...mapped,
            lastOpenedAt: data.lastOpenedAt ? toIsoString(data.lastOpenedAt) : undefined,
            submittedAt: data.submittedAt ? toIsoString(data.submittedAt) : undefined,
            reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : undefined,
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const remoteTokens = new Set(remoteMatches.map((m) => m.token));
      const merged = [
        ...remoteMatches,
        ...localMatches.filter((m) => !remoteTokens.has(m.token)),
      ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const activeLink =
        merged.find((item) => item.status === 'active' && !isUpdateLinkExpired(item)) || null;
      return { activeLink, latestLink: merged[0] || null };
    } catch {
      // Fall back to local cache
    }
  }

  const activeLink =
    localMatches.find((item) => item.status === 'active' && !isUpdateLinkExpired(item)) || null;
  return { activeLink, latestLink: localMatches[0] || null };
}

export async function getOrCreateActiveProfileUpdateLink(
  submission: KarmaSubmission,
  createdBy: { uid: string; displayName: string },
  preGeneratedToken?: string
): Promise<{ link: KarmaProfileUpdateLink; createdNew: boolean }> {
  const { activeLink } = await getProfileUpdateLinkStatusForSubmission(submission.id);
  if (activeLink) {
    return { link: activeLink, createdNew: false };
  }
  const created = await createProfileUpdateLink(submission, createdBy, preGeneratedToken);
  return { link: created, createdNew: true };
}

export async function listPendingProfileUpdateLinks(): Promise<KarmaProfileUpdateLink[]> {
  if (isFirebaseConfigured && db) {
    try {
      const q = query(
        collection(db, 'karmaProfileUpdateLinks'),
        where('status', '==', 'submitted')
      );
      const snap = await getDocs(q);
      const remoteList = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const mapped = mapWithCreatedAt<KarmaProfileUpdateLink>(d.id, data);
          return {
            ...mapped,
            submittedAt: data.submittedAt ? toIsoString(data.submittedAt) : mapped.createdAt,
            lastOpenedAt: data.lastOpenedAt ? toIsoString(data.lastOpenedAt) : undefined,
            reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : undefined,
          };
        })
        .sort((a, b) => (b.submittedAt || b.createdAt).localeCompare(a.submittedAt || a.createdAt));
      return remoteList;
    } catch {
      // Fallback to localStorage cache
    }
  }
  return readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, [])
    .filter((item) => item.status === 'submitted')
    .sort((a, b) => (b.submittedAt || b.createdAt).localeCompare(a.submittedAt || a.createdAt));
}

export async function approveProfileUpdateLinkByAdmin(params: {
  link: KarmaProfileUpdateLink;
  finalMatrimonial: MatrimonialDetails;
  targetStatus: ModerationStatus;
  adminNote?: string;
  reviewerEmail?: string | null;
}): Promise<void> {
  const sanitized = sanitizeMatrimonialForRuleValidation(params.finalMatrimonial);
  await updateMatrimonialEntryByAdmin(
    params.link.submissionId,
    sanitized,
    params.targetStatus,
    params.adminNote
  );

  const nextLinkStatus = params.targetStatus === 'approved' ? 'approved' : 'submitted';
  const reviewedAt = new Date().toISOString();
  const localList = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []);
  writeLocal(
    LOCAL_KEYS.profileUpdateLinks,
    localList.map((item) =>
      item.token === params.link.token
        ? {
            ...item,
            status: nextLinkStatus,
            updatedMatrimonial: sanitized,
            reviewedAt,
            reviewedByEmail: params.reviewerEmail || undefined,
          }
        : item
    )
  );

  if (isFirebaseConfigured && db) {
    try {
      await runFirestoreWrite(() =>
        updateDoc(
          doc(db!, 'karmaProfileUpdateLinks', params.link.token),
          stripUndefined({
            status: nextLinkStatus,
            updatedMatrimonial: sanitized,
            reviewedAt: serverTimestamp(),
            reviewedByEmail: (params.reviewerEmail || 'admin@suryapunj.org').slice(0, 254),
          })
        )
      );
    } catch {
      // Ignore if link exists only in local cache
    }
  }
}

export async function rejectProfileUpdateLinkByAdmin(
  linkToken: string,
  reviewerEmail?: string | null
): Promise<void> {
  const cleanToken = linkToken.trim();
  const localList = readLocal<KarmaProfileUpdateLink[]>(LOCAL_KEYS.profileUpdateLinks, []);
  writeLocal(
    LOCAL_KEYS.profileUpdateLinks,
    localList.map((item) =>
      item.token === cleanToken
        ? {
            ...item,
            status: 'rejected',
            reviewedAt: new Date().toISOString(),
            reviewedByEmail: reviewerEmail || undefined,
          }
        : item
    )
  );

  if (isFirebaseConfigured && db) {
    try {
      await runFirestoreWrite(() =>
        updateDoc(
          doc(db!, 'karmaProfileUpdateLinks', cleanToken),
          stripUndefined({
            status: 'rejected',
            reviewedAt: serverTimestamp(),
            reviewedByEmail: (reviewerEmail || 'admin@suryapunj.org').slice(0, 254),
          })
        )
      );
    } catch {
      // Ignore offline/local cache error
    }
  }
}
