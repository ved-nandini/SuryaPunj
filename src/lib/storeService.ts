import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import sammelanFlyer from '../assets/media/sammelan_flyer.jpg';
import sammelanPoster from '../assets/media/sammelan_poster.jpg';
import type {
  AdminRoleAssignment,
  AppKarmaConfig,
  KarmaFeedPost,
  KarmaPayment,
  KarmaSubmission,
  KarmaVideo,
  ModerationStatus,
  UserProfile,
  UserRole,
} from '../types/models';
import { db, isFirebaseConfigured, storage } from './firebase';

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
  submissions: 'suryapunj_karma_submissions',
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

const SEED_SUBMISSIONS: KarmaSubmission[] = [
  {
    id: 'seed-sub-1',
    refCode: 'JSP-MAT-1001',
    formType: 'matrimonial',
    submittedByUid: 'seed-parent-1',
    submittedByEmail: 'rajput.family1@example.com',
    submittedByName: 'प्रताप सिंह सिसोदिया',
    status: 'approved',
    createdAt: '2026-11-21T12:00:00+05:30',
    matrimonial: {
      submittedByRelation: 'father',
      gender: 'groom',
      candidateName: 'हर्षवर्धन सिंह सिसोदिया',
      dobOrAge: '26 वर्ष (14/08/2000)',
      height: '5\' 10"',
      education: 'B.Tech (Computer Science), M.B.A.',
      occupation: 'Software Manager, Indore',
      gotraOrKul: 'सिसोदिया / वशिष्ठ गोत्र',
      fatherName: 'श्री प्रताप सिंह सिसोदिया',
      motherName: 'श्रीमती रेखा कुंवर सिसोदिया',
      cityState: 'इंदौर, मध्य प्रदेश',
      contactPhone: '+91 98270 XXXXX',
      about: 'सुसंस्कृत संयुक्त परिवार, पैतृक निवास बुरहानपुर।',
    },
  },
  {
    id: 'seed-sub-2',
    refCode: 'JSP-MAT-1002',
    formType: 'matrimonial',
    submittedByUid: 'seed-parent-2',
    submittedByEmail: 'rajput.family2@example.com',
    submittedByName: 'वीरेंद्र सिंह पवार',
    status: 'approved',
    createdAt: '2026-11-23T14:15:00+05:30',
    matrimonial: {
      submittedByRelation: 'father',
      gender: 'bride',
      candidateName: 'अन्विता कुंवर पवार',
      dobOrAge: '24 वर्ष (03/03/2002)',
      height: '5\' 5"',
      education: 'M.Sc., B.Ed.',
      occupation: 'Lecturer / Educator, Burhanpur',
      gotraOrKul: 'पवार / भारद्वाज गोत्र',
      fatherName: 'श्री वीरेंद्र सिंह पवार',
      motherName: 'श्रीमती गायत्री देवी पवार',
      cityState: 'बुरहानपुर, मध्य प्रदेश',
      contactPhone: '+91 94250 XXXXX',
      about: 'पारिवारिक मूल्यों व आधुनिक शिक्षा का संतुलित संगम।',
    },
  },
  {
    id: 'seed-sub-3',
    refCode: 'JSP-MAT-1003',
    formType: 'matrimonial',
    submittedByUid: 'demo-user-01',
    submittedByEmail: 'member.demo@gmail.com',
    submittedByName: 'डेमो सदस्य',
    status: 'pending',
    createdAt: '2026-11-27T18:00:00+05:30',
    matrimonial: {
      submittedByRelation: 'self',
      gender: 'groom',
      candidateName: 'आदित्य सिंह चौहान',
      dobOrAge: '27 वर्ष (19/05/1999)',
      height: '5\' 11"',
      education: 'B.E. Civil Engineering',
      occupation: 'Infrastructure Consultant, Bhopal',
      gotraOrKul: 'चौहान / वत्स गोत्र',
      fatherName: 'श्री सुरेंद्र सिंह चौहान',
      motherName: 'श्रीमती मीना देवी चौहान',
      cityState: 'भोपाल, मध्य प्रदेश',
      contactPhone: '+91 93001 XXXXX',
      about: 'एडमिन वेरिफिकेशन हेतु लंबित सैंपल प्रोफाइल।',
    },
  },
];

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

export async function fileToUploadUrl(file: File, storagePath: string): Promise<string> {
  if (isFirebaseConfigured && storage) {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  }
  // In preview mode without Firebase, convert small files to DataURL (or ObjectURL fallback for large videos)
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

// --- Config ---
export async function getKarmaConfig(): Promise<AppKarmaConfig> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'appConfig', 'karma'));
    if (snap.exists()) return snap.data() as AppKarmaConfig;
  }
  return readLocal(LOCAL_KEYS.config, SEED_CONFIG);
}

export async function updateKarmaConfig(partial: Partial<AppKarmaConfig>): Promise<AppKarmaConfig> {
  const current = await getKarmaConfig();
  const next = { ...current, ...partial };
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'appConfig', 'karma'), next, { merge: true });
    return next;
  }
  writeLocal(LOCAL_KEYS.config, next);
  return next;
}

// --- Feed Posts ---
export async function listKarmaFeed(): Promise<KarmaFeedPost[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaFeed'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KarmaFeedPost, 'id'>) }));
  }
  const posts = readLocal<KarmaFeedPost[]>(LOCAL_KEYS.feed, SEED_FEED);
  return [...posts].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.createdAt.localeCompare(a.createdAt));
}

export async function createKarmaFeedPost(post: Omit<KarmaFeedPost, 'id' | 'createdAt'>): Promise<KarmaFeedPost> {
  const createdAt = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const docRef = await addDoc(collection(db, 'karmaFeed'), { ...post, createdAt });
    return { id: docRef.id, ...post, createdAt };
  }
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
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KarmaVideo, 'id'>) }));
    }
    const approvedQuery = query(
      collection(db, 'karmaVideos'),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc')
    );
    const approvedSnap = await getDocs(approvedQuery);
    const map = new Map<string, KarmaVideo>();
    for (const d of approvedSnap.docs) {
      map.set(d.id, { id: d.id, ...(d.data() as Omit<KarmaVideo, 'id'>) });
    }
    if (currentUid) {
      const ownQuery = query(collection(db, 'karmaVideos'), where('uploadedByUid', '==', currentUid));
      const ownSnap = await getDocs(ownQuery);
      for (const d of ownSnap.docs) {
        map.set(d.id, { id: d.id, ...(d.data() as Omit<KarmaVideo, 'id'>) });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
    const docRef = await addDoc(collection(db, 'karmaVideos'), { ...video, status, createdAt });
    return { id: docRef.id, ...video, status, createdAt };
  }
  const list = readLocal<KarmaVideo[]>(LOCAL_KEYS.videos, SEED_VIDEOS);
  const item: KarmaVideo = { id: `vid-${Date.now()}`, ...video, status, createdAt };
  writeLocal(LOCAL_KEYS.videos, [item, ...list]);
  return item;
}

export async function moderateKarmaVideo(id: string, status: ModerationStatus): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'karmaVideos', id), { status });
    return;
  }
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
    const docRef = await addDoc(collection(db, 'karmaSubmissions'), {
      ...payload,
      refCode,
      status,
      createdAt,
    });
    return { id: docRef.id, ...payload, refCode, status, createdAt };
  }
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
      .map((d) => ({ id: d.id, ...(d.data() as Omit<KarmaSubmission, 'id'>) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  return list.filter((s) => s.submittedByUid === uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllSubmissionsForAdmin(): Promise<KarmaSubmission[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaSubmissions'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KarmaSubmission, 'id'>) }));
  }
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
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
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KarmaSubmission, 'id'>) }));
  }
  return readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS)
    .filter((s) => s.formType === 'matrimonial' && s.status === 'approved')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function moderateSubmission(id: string, status: ModerationStatus, adminNote?: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'karmaSubmissions', id), { status, ...(adminNote ? { adminNote } : {}) });
    return;
  }
  const list = readLocal<KarmaSubmission[]>(LOCAL_KEYS.submissions, SEED_SUBMISSIONS);
  writeLocal(
    LOCAL_KEYS.submissions,
    list.map((s) => (s.id === id ? { ...s, status, adminNote } : s))
  );
}

// --- QR Payments ---
export async function submitKarmaPayment(
  payload: Omit<KarmaPayment, 'id' | 'status' | 'createdAt'>
): Promise<KarmaPayment> {
  const createdAt = new Date().toISOString();
  const status: ModerationStatus = 'pending';
  if (isFirebaseConfigured && db) {
    const docRef = await addDoc(collection(db, 'karmaPayments'), { ...payload, status, createdAt });
    return { id: docRef.id, ...payload, status, createdAt };
  }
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
      .map((d) => ({ id: d.id, ...(d.data() as Omit<KarmaPayment, 'id'>) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return readLocal<KarmaPayment[]>(LOCAL_KEYS.payments, [])
    .filter((p) => p.uid === uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllPaymentsForAdmin(): Promise<KarmaPayment[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'karmaPayments'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KarmaPayment, 'id'>) }));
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
      reviewedAt,
      ...(adminNote ? { adminNote } : {}),
    });
    if (status === 'approved') {
      batch.update(doc(db, 'users', payment.uid), { karmaDirectoryPaid: true });
    }
    await batch.commit();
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
    const snap = await getDocs(collection(db, 'roleAssignments'));
    return snap.docs.map((d) => d.data() as AdminRoleAssignment);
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
    await setDoc(doc(db, 'roleAssignments', normalized), assignment);
    // Also update existing user doc if already registered
    const q = query(collection(db, 'users'), where('email', '==', normalized));
    const snap = await getDocs(q);
    for (const u of snap.docs) {
      await updateDoc(u.ref, { role, assignedSegments });
    }
    return;
  }

  const list = readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
  const filtered = list.filter((a) => a.email !== normalized);
  writeLocal(LOCAL_KEYS.roleAssignments, [assignment, ...filtered]);
}

export async function deleteRoleAssignment(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'roleAssignments', normalized));
    const q = query(collection(db, 'users'), where('email', '==', normalized));
    const snap = await getDocs(q);
    for (const u of snap.docs) {
      await updateDoc(u.ref, { role: 'user', assignedSegments: [] });
    }
    return;
  }

  const list = readLocal<AdminRoleAssignment[]>(LOCAL_KEYS.roleAssignments, []);
  writeLocal(
    LOCAL_KEYS.roleAssignments,
    list.filter((a) => a.email !== normalized)
  );
}
