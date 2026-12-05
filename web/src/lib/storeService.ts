import {
  addDoc,
  collection,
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
import { httpsCallable } from 'firebase/functions';
import sammelanFlyer from '../assets/media/sammelan_flyer.jpg';
import sammelanPoster from '../assets/media/sammelan_poster.jpg';
import { SAMMELAN_DIRECTORY_2026 } from '../data/sammelanDirectory2026';
import { NOT_AVAILABLE_TEXT } from './biodataCompleteness';
import type {
  AdminRoleAssignment,
  AppKarmaConfig,
  KarmaFeedPost,
  KarmaPayment,
  KarmaSubmission,
  KarmaVideo,
  MatrimonialDetails,
  ModerationStatus,
  SegmentNotice,
  StaffAttendanceRecord,
  UserProfile,
  UserRole,
} from '../types/models';
import {
  auth,
  db,
  firebaseConfigError,
  functions,
  hasStorageBucket,
  isExplicitDemoMode,
  isFirebaseConfigured,
  isSafeSyntheticStaging,
  isStagingReadOnly,
  storage,
} from './firebase';
import { stripUndefined, toIsoString } from './firestoreUtils';

function assertDemoFallbackAllowed(operation: string): void {
  if (!isExplicitDemoMode && !isSafeSyntheticStaging) {
    throw new Error(
      firebaseConfigError ||
        `[SECURITY] Operation "${operation}" blocked: Firebase is not configured and local demo mode is disabled.`
    );
  }
}

function assertStagingWritable(operation: string): void {
  if (isStagingReadOnly) {
    throw new Error(
      `[STAGING READ-ONLY] Write operation "${operation}" is disabled in /testing/ Staging to protect Production data.`
    );
  }
}

const DRAWABLE_MEDIA_MAP: Record<string, string> = {
  media_sammelan_poster: sammelanPoster,
  media_sammelan_flyer: sammelanFlyer,
};

function mapFeedDoc(id: string, raw: Record<string, unknown>): KarmaFeedPost {
  const drawableKey = typeof raw.drawableKey === 'string' ? raw.drawableKey : undefined;
  const rawImage = typeof raw.imageUrl === 'string' && raw.imageUrl ? raw.imageUrl : undefined;
  return {
    ...(raw as unknown as Omit<KarmaFeedPost, 'id'>),
    id,
    imageUrl: rawImage ?? (drawableKey ? DRAWABLE_MEDIA_MAP[drawableKey] : undefined),
    drawableKey,
    createdAt: toIsoString(raw.createdAt),
  };
}

function mapWithCreatedAt<T extends { id: string; createdAt: string }>(
  id: string,
  raw: Record<string, unknown>
): T {
  return {
    ...(raw as unknown as Omit<T, 'id'>),
    id,
    createdAt: toIsoString(raw.createdAt),
  } as T;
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
};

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
      '1) विवाह परिचय निर्देशिका: वर-वधू का पूरा बायोडाटा (जन्मतिथि, कद, रंग, गोत्र, मामा का गोत्र, शिक्षा, व्यवसाय, मासिक आय व अभिभावक नंबर) पंजीयन फॉर्म से जमा करें। डिजिटल निर्देशिका में फ़ोटो एडिट मास्टर एडमिन द्वारा भी अद्यतन की जाती है।\n2) मेधावी छात्र सम्मान: कक्षा 10वीं व 12वीं में 75% या उससे अधिक अंक प्राप्त विद्यार्थियों की अंकसूची अपलोड करें।\n3) समाज गौरव सम्मान: समाज सेवा, शिक्षा, प्रशासन, कृषि व उद्यम में विशिष्ट योगदान देने वालों का नामांकन करें।',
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

async function compressImageToDataUrl(file: File, maxLen = 330_000): Promise<string> {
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
  assertStagingWritable('fileToUploadUrl');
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
  assertDemoFallbackAllowed('fileToUploadUrl');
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
  assertStagingWritable('uploadPublicOrUserRegistrationMedia');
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
    const snap = await getDoc(doc(db, 'appConfig', 'karma'));
    if (snap.exists()) {
      const data = snap.data() as Partial<AppKarmaConfig>;
      return { ...SEED_CONFIG, ...data };
    }
    return SEED_CONFIG;
  }
  assertDemoFallbackAllowed('getKarmaConfig');
  return readLocal(LOCAL_KEYS.config, SEED_CONFIG);
}

export async function updateKarmaConfig(partial: Partial<AppKarmaConfig>): Promise<AppKarmaConfig> {
  assertStagingWritable('updateKarmaConfig');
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
    await setDoc(doc(db, 'appConfig', 'karma'), payload, { merge: true });
    return next;
  }
  assertDemoFallbackAllowed('updateKarmaConfig');
  writeLocal(LOCAL_KEYS.config, next);
  return next;
}

// --- Feed Posts ---
export async function listKarmaFeed(): Promise<KarmaFeedPost[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaFeed'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapFeedDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.createdAt.localeCompare(a.createdAt));
  }
  assertDemoFallbackAllowed('listKarmaFeed');
  const posts = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
  return [...posts].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.createdAt.localeCompare(a.createdAt));
}

export async function createKarmaFeedPost(post: Omit<KarmaFeedPost, 'id' | 'createdAt'>): Promise<KarmaFeedPost> {
  assertStagingWritable('createKarmaFeedPost');
  const createdAt = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const payload = stripUndefined({
      ...post,
      imageUrl: post.imageUrl || undefined,
      location: post.location || undefined,
      pinned: Boolean(post.pinned),
      createdAt: serverTimestamp(),
    });
    const docRef = await addDoc(collection(db, 'karmaFeed'), payload);
    return { id: docRef.id, ...post, createdAt };
  }
  assertDemoFallbackAllowed('createKarmaFeedPost');
  const list = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
  const item: KarmaFeedPost = { id: `feed-${Date.now()}`, ...post, createdAt };
  writeLocal(LOCAL_KEYS.feed, [item, ...list]);
  return item;
}

// --- Videos ---
export async function listKarmaVideos(includeAllForAdmin = false, currentUid?: string): Promise<KarmaVideo[]> {
  if (isFirebaseConfigured && db) {
    if (includeAllForAdmin) {
      const snap = await getDocs(query(collection(db, 'karmaVideos'), orderBy('createdAt', 'desc')));
      return snap.docs.map((d) => mapWithCreatedAt<KarmaVideo>(d.id, d.data() as Record<string, unknown>));
    }
    const approvedQuery = query(
      collection(db, 'karmaVideos'),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc')
    );
    const approvedSnap = await getDocs(approvedQuery);
    const map = new Map<string, KarmaVideo>();
    for (const d of approvedSnap.docs) {
      map.set(d.id, mapWithCreatedAt<KarmaVideo>(d.id, d.data() as Record<string, unknown>));
    }
    if (currentUid) {
      const ownQuery = query(collection(db, 'karmaVideos'), where('uploadedByUid', '==', currentUid));
      const ownSnap = await getDocs(ownQuery);
      for (const d of ownSnap.docs) {
        map.set(d.id, mapWithCreatedAt<KarmaVideo>(d.id, d.data() as Record<string, unknown>));
      }
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  assertDemoFallbackAllowed('listKarmaVideos');
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (includeAllForAdmin) return sorted;
  return sorted.filter((v) => v.status === 'approved' || (currentUid && v.uploadedByUid === currentUid));
}

export async function submitKarmaVideo(
  video: Omit<KarmaVideo, 'id' | 'createdAt' | 'status'> & { status?: ModerationStatus }
): Promise<KarmaVideo> {
  assertStagingWritable('submitKarmaVideo');
  const createdAt = new Date().toISOString();
  const status: ModerationStatus = video.status || (video.uploaderRole !== 'user' ? 'approved' : 'pending');
  if (isFirebaseConfigured && db) {
    const payload = stripUndefined({
      ...video,
      status,
      createdAt: serverTimestamp(),
    });
    const docRef = await addDoc(collection(db, 'karmaVideos'), payload);
    return { id: docRef.id, ...video, status, createdAt };
  }
  assertDemoFallbackAllowed('submitKarmaVideo');
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  const item: KarmaVideo = { id: `vid-${Date.now()}`, ...video, status, createdAt };
  writeLocal(LOCAL_KEYS.videos, [item, ...list]);
  return item;
}

export async function moderateKarmaVideo(id: string, status: ModerationStatus): Promise<void> {
  assertStagingWritable('moderateKarmaVideo');
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'karmaVideos', id), { status });
    return;
  }
  assertDemoFallbackAllowed('moderateKarmaVideo');
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  writeLocal(
    LOCAL_KEYS.videos,
    list.map((v) => (v.id === id ? { ...v, status } : v))
  );
}

// --- Submissions (Enquiry / Matrimonial / Meritorious Student / Samaj Gaurav) ---
export async function submitKarmaForm(
  payload: Omit<KarmaSubmission, 'id' | 'refCode' | 'status' | 'createdAt'>
): Promise<KarmaSubmission> {
  assertStagingWritable('submitKarmaForm');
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
  const status: ModerationStatus = 'pending';

  if (isFirebaseConfigured && db) {
    const cleanPayload = stripUndefined({
      ...payload,
      refCode,
      status,
      createdAt: serverTimestamp(),
    });
    const docRef = await addDoc(collection(db, 'karmaSubmissions'), cleanPayload);
    return { id: docRef.id, ...payload, refCode, status, createdAt };
  }
  assertDemoFallbackAllowed('submitKarmaForm');
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  const item: KarmaSubmission = { id: `sub-${Date.now()}`, ...payload, refCode, status, createdAt };
  writeLocal(LOCAL_KEYS.submissions, [item, ...list]);
  return item;
}

export async function listUserSubmissions(uid: string): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaSubmissions'), where('submittedByUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  assertDemoFallbackAllowed('listUserSubmissions');
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  return list.filter((s) => s.submittedByUid === uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllSubmissionsForAdmin(): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaSubmissions'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>));
  }
  assertDemoFallbackAllowed('listAllSubmissionsForAdmin');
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

export async function listApprovedMatrimonialDirectory(): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'karmaSubmissions'),
      where('formType', '==', 'matrimonial'),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>))
      .sort(compareSerialNumbers);
  }
  assertDemoFallbackAllowed('listApprovedMatrimonialDirectory');
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS)
    .filter((s) => s.formType === 'matrimonial' && s.status === 'approved')
    .sort(compareSerialNumbers);
}

export async function listDirectorySubmissions(
  includeUnapproved: boolean
): Promise<KarmaSubmission[]> {
  if (!includeUnapproved) {
    return listApprovedMatrimonialDirectory();
  }
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'karmaSubmissions'),
      where('formType', '==', 'matrimonial'),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>))
      .sort(compareSerialNumbers);
  }
  assertDemoFallbackAllowed('listDirectorySubmissions');
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS)
    .filter((s) => s.formType === 'matrimonial')
    .sort(compareSerialNumbers);
}

export async function moderateSubmission(id: string, status: ModerationStatus, adminNote?: string): Promise<void> {
  assertStagingWritable('moderateSubmission');
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'karmaSubmissions', id), { status, ...(adminNote ? { adminNote } : {}) });
    return;
  }
  assertDemoFallbackAllowed('moderateSubmission');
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
  assertStagingWritable('updateMatrimonialEntryByAdmin');
  const cleanedMatrimonial = stripUndefined({
    ...matrimonial,
    fatherName: matrimonial.fatherName?.trim() || NOT_AVAILABLE_TEXT,
    motherName: matrimonial.motherName?.trim() || NOT_AVAILABLE_TEXT,
    dobOrAge: matrimonial.dobOrAge?.trim() || NOT_AVAILABLE_TEXT,
    height: matrimonial.height?.trim() || NOT_AVAILABLE_TEXT,
    education: matrimonial.education?.trim() || NOT_AVAILABLE_TEXT,
    gotraOrKul: matrimonial.gotraOrKul?.trim() || NOT_AVAILABLE_TEXT,
    occupation: matrimonial.occupation?.trim() || NOT_AVAILABLE_TEXT,
    cityState: matrimonial.cityState?.trim() || NOT_AVAILABLE_TEXT,
    contactPhone: matrimonial.contactPhone?.trim() || NOT_AVAILABLE_TEXT,
  });
  if (isFirebaseConfigured && db) {
    await updateDoc(
      doc(db, 'karmaSubmissions', id),
      stripUndefined({
        matrimonial: cleanedMatrimonial,
        ...(status ? { status } : {}),
        ...(adminNote !== undefined ? { adminNote } : {}),
      })
    );
    return;
  }
  assertDemoFallbackAllowed('updateMatrimonialEntryByAdmin');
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
  assertStagingWritable('importMatrimonialEntriesBatch');
  const now = Date.now();
  const createdRecords: KarmaSubmission[] = entries.map((entry, idx) => {
    const serialNo =
      entry.serialNo?.trim() || String(startingSerial + idx).padStart(2, '0');
    const refCode = `JSP-MAT-${String(2000 + idx).padStart(4, '0')}`;
    const normalized: MatrimonialDetails = {
      ...entry,
      serialNo,
      motherName: entry.motherName?.trim() || '—',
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
    await batch.commit();
    return createdRecords;
  }

  assertDemoFallbackAllowed('importMatrimonialEntriesBatch');
  const existing = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  writeLocal(LOCAL_KEYS.submissions, [...createdRecords, ...existing]);
  return createdRecords;
}

export async function syncDirectoryDatasetToFirestore(options?: {
  refreshExisting?: boolean;
}): Promise<{ created: number; updated: number; skipped: number }> {
  assertStagingWritable('syncDirectoryDatasetToFirestore');
  const refreshExisting = Boolean(options?.refreshExisting);
  let created = 0;
  let updated = 0;
  let skipped = 0;

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const snap = await getDocs(
      query(collection(firestore, 'karmaSubmissions'), where('formType', '==', 'matrimonial'))
    );
    const existingById = new Map<string, KarmaSubmission>();
    snap.docs.forEach((d) => {
      existingById.set(d.id, mapWithCreatedAt<KarmaSubmission>(d.id, d.data() as Record<string, unknown>));
    });

    const batch = writeBatch(firestore);
    let ops = 0;

    for (const item of SAMMELAN_DIRECTORY_2026) {
      const existing = existingById.get(item.id);
      const docRef = doc(firestore, 'karmaSubmissions', item.id);
      if (!existing) {
        batch.set(
          docRef,
          stripUndefined({
            refCode: item.refCode,
            formType: item.formType,
            submittedByUid: item.submittedByUid,
            submittedByEmail: item.submittedByEmail,
            submittedByName: item.submittedByName,
            status: item.status,
            adminNote: item.adminNote,
            createdAt: serverTimestamp(),
            matrimonial: item.matrimonial
              ? stripUndefined(item.matrimonial as unknown as Record<string, unknown>)
              : undefined,
          })
        );
        created++;
        ops++;
      } else if (refreshExisting && item.matrimonial) {
        const existingPhoto = existing.matrimonial?.photoUrl?.trim();
        const isCustomUploadedPhoto =
          Boolean(existingPhoto) &&
          (/^https?:\/\//i.test(existingPhoto!) || /^data:image\//i.test(existingPhoto!));
        const mergedPhotoUrl = isCustomUploadedPhoto ? existingPhoto : item.matrimonial.photoUrl;
        const nextMatrimonial = stripUndefined({
          ...(existing.matrimonial || {}),
          ...item.matrimonial,
          photoUrl: mergedPhotoUrl,
        } as unknown as Record<string, unknown>);
        batch.update(docRef, { matrimonial: nextMatrimonial });
        updated++;
        ops++;
      } else {
        skipped++;
      }
    }

    if (ops > 0) {
      await batch.commit();
    }
    return { created, updated, skipped };
  }

  assertDemoFallbackAllowed('syncDirectoryDatasetToFirestore');
  const current = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  const byId = new Map(current.map((s) => [s.id, s]));
  const nextList = [...current];

  for (const item of SAMMELAN_DIRECTORY_2026) {
    const existing = byId.get(item.id);
    if (!existing) {
      nextList.push(item);
      created++;
    } else if (refreshExisting && item.matrimonial) {
      const existingPhoto = existing.matrimonial?.photoUrl?.trim();
      const isCustomUploadedPhoto =
        Boolean(existingPhoto) &&
        (/^https?:\/\//i.test(existingPhoto!) || /^data:image\//i.test(existingPhoto!));
      const mergedMatrimonial: MatrimonialDetails = {
        ...existing.matrimonial,
        ...item.matrimonial,
        photoUrl: isCustomUploadedPhoto ? existingPhoto : item.matrimonial.photoUrl,
      };
      const idx = nextList.findIndex((s) => s.id === item.id);
      if (idx >= 0) {
        nextList[idx] = { ...existing, matrimonial: mergedMatrimonial };
      }
      updated++;
    } else {
      skipped++;
    }
  }
  writeLocal(LOCAL_KEYS.submissions, nextList);
  return { created, updated, skipped };
}

// --- QR Payments ---
export async function submitKarmaPayment(
  payload: Omit<KarmaPayment, 'id' | 'status' | 'createdAt'>
): Promise<KarmaPayment> {
  assertStagingWritable('submitKarmaPayment');
  const createdAt = new Date().toISOString();
  const status: ModerationStatus = 'pending';
  if (isFirebaseConfigured && db) {
    const cleanPayload = stripUndefined({
      ...payload,
      status,
      createdAt: serverTimestamp(),
    });
    const docRef = await addDoc(collection(db, 'karmaPayments'), cleanPayload);
    return { id: docRef.id, ...payload, status, createdAt };
  }
  assertDemoFallbackAllowed('submitKarmaPayment');
  const list = readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, []);
  const item: KarmaPayment = { id: `pay-${Date.now()}`, ...payload, status, createdAt };
  writeLocal(LOCAL_KEYS.payments, [item, ...list]);
  return item;
}

export async function listUserPayments(uid: string): Promise<KarmaPayment[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaPayments'), where('uid', '==', uid));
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
  }
  assertDemoFallbackAllowed('listUserPayments');
  return readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, [])
    .filter((p) => p.uid === uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllPaymentsForAdmin(): Promise<KarmaPayment[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaPayments'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        ...mapWithCreatedAt<KarmaPayment>(d.id, raw),
        reviewedAt: raw.reviewedAt ? toIsoString(raw.reviewedAt) : undefined,
      };
    });
  }
  assertDemoFallbackAllowed('listAllPaymentsForAdmin');
  return readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function verifyKarmaPayment(
  payment: KarmaPayment,
  status: 'approved' | 'rejected',
  adminNote?: string
): Promise<void> {
  assertStagingWritable('verifyKarmaPayment');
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
    await batch.commit();
    return;
  }

  assertDemoFallbackAllowed('verifyKarmaPayment');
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

// --- Master Admin / Project-Scoped Role Assignments ---
export async function listRoleAssignments(
  isMasterAdmin = true,
  assignedSegments: string[] = []
): Promise<AdminRoleAssignment[]> {
  if (isFirebaseConfigured && db) {
    let snap;
    if (isMasterAdmin) {
      snap = await getDocs(collection(db, 'roleAssignments'));
    } else {
      const scoped = assignedSegments.filter((s) => s && s !== 'all').slice(0, 10);
      if (scoped.length === 0) return [];
      snap = await getDocs(
        query(collection(db, 'roleAssignments'), where('assignedSegments', 'array-contains-any', scoped))
      );
    }
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        email: String(raw.email || d.id),
        role: (raw.role as UserRole) || 'user',
        designation: typeof raw.designation === 'string' ? raw.designation : undefined,
        assignedSegments: Array.isArray(raw.assignedSegments) ? (raw.assignedSegments as string[]) : [],
        segmentRoles: (raw.segmentRoles as Record<string, string>) || undefined,
        staffPermissions: Array.isArray(raw.staffPermissions) ? (raw.staffPermissions as string[]) : undefined,
        updatedAt: toIsoString(raw.updatedAt),
      };
    });
  }
  assertDemoFallbackAllowed('listRoleAssignments');
  return readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
}

export async function saveRoleAssignment(
  email: string,
  role: UserRole,
  assignedSegments: string[],
  options?: {
    designation?: string;
    segmentRoles?: Record<string, string>;
    staffPermissions?: string[];
  }
): Promise<void> {
  assertStagingWritable('saveRoleAssignment');
  const normalized = email.trim().toLowerCase();
  const assignment: AdminRoleAssignment = {
    email: normalized,
    role,
    designation: options?.designation,
    assignedSegments,
    segmentRoles: options?.segmentRoles,
    staffPermissions: options?.staffPermissions,
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    if (!functions) {
      throw new Error('Role assignment service is unavailable.');
    }
    const assignFn = httpsCallable(functions, 'assignSeaRole');
    await assignFn({
      email: normalized,
      role,
      designation: options?.designation?.trim() || undefined,
      assignedSegments,
      segmentRoles: options?.segmentRoles,
      staffPermissions: options?.staffPermissions,
    });
    if (auth?.currentUser?.email?.trim().toLowerCase() === normalized) {
      await auth.currentUser.getIdToken(true);
    }
    return;
  }

  assertDemoFallbackAllowed('saveRoleAssignment');
  const list = readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
  const filtered = list.filter((a) => a.email !== normalized);
  writeLocal(LOCAL_KEYS.roleAssignments, [assignment, ...filtered]);
}

export async function deleteRoleAssignment(email: string): Promise<void> {
  assertStagingWritable('deleteRoleAssignment');
  const normalized = email.trim().toLowerCase();
  if (isFirebaseConfigured && db) {
    if (!functions) {
      throw new Error('Role assignment service is unavailable.');
    }
    const assignFn = httpsCallable(functions, 'assignSeaRole');
    await assignFn({
      email: normalized,
      role: 'user',
      assignedSegments: [],
      segmentRoles: {},
      staffPermissions: [],
    });
    return;
  }

  assertDemoFallbackAllowed('deleteRoleAssignment');
  const list = readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
  writeLocal(
    LOCAL_KEYS.roleAssignments,
    list.filter((a) => a.email !== normalized)
  );
}

// --- Canonical Staff Attendance (Server-Authorized Cloud Function Path) ---
export async function submitStaffAttendance(
  record: Omit<StaffAttendanceRecord, 'id' | 'createdAt'>
): Promise<StaffAttendanceRecord> {
  assertStagingWritable('submitStaffAttendance');
  const createdAt = new Date().toISOString();
  const cleanPayload = {
    uid: record.uid,
    userEmail: record.userEmail.trim().toLowerCase(),
    userName: record.userName.trim().slice(0, 100),
    userRole: record.userRole,
    segmentId: record.segmentId.trim().slice(0, 60),
    segmentName: record.segmentName.trim().slice(0, 150),
    designation: record.designation.trim().slice(0, 120),
    attendanceType: record.attendanceType,
    latitude: record.latitude,
    longitude: record.longitude,
    accuracyMeters: record.accuracyMeters,
    locationAddress: record.locationAddress.trim().slice(0, 300),
    photoUrl: record.photoUrl,
    notes: (record.notes || '').trim().slice(0, 500),
  };

  if (isFirebaseConfigured && db) {
    if (!functions) {
      throw new Error(
        'Attendance service unavailable: Cloud Functions must be deployed before recording staff attendance.'
      );
    }
    const writeFn = httpsCallable<
      typeof cleanPayload,
      { attendanceId: string; designation?: string }
    >(functions, 'writeStaffAttendance');
    const result = await writeFn({
      ...cleanPayload,
    });
    return {
      id: result.data.attendanceId,
      ...cleanPayload,
      designation: result.data.designation || cleanPayload.designation,
      createdAt,
    };
  }

  assertDemoFallbackAllowed('submitStaffAttendance');
  const localKey = 'suryapunj_staff_attendance';
  const existing = readLocal<StaffAttendanceRecord[]>(localKey, []);
  const created: StaffAttendanceRecord = { id: `att-${Date.now()}`, ...cleanPayload, createdAt };
  writeLocal(localKey, [created, ...existing]);
  return created;
}

export async function listSegmentNotices(segmentId: string): Promise<SegmentNotice[]> {
  const collectionName =
    segmentId === 'sea'
      ? 'seaNotices'
      : segmentId === 'mothers-lap'
        ? 'mothersLapNotices'
        : null;

  if (!collectionName) return [];
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, collectionName), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapWithCreatedAt<SegmentNotice>(d.id, d.data() as Record<string, unknown>));
  }
  assertDemoFallbackAllowed('listSegmentNotices');
  return [];
}
