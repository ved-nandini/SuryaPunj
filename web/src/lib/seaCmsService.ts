import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { createInitialSeaBundle, SEA_SECTION_ORDER } from '../data/seaProfileSeed';
import type {
  SeaAuditLogEntry,
  SeaCmsMeta,
  SeaDocumentBundle,
  SeaSectionId,
  SeaSectionRecord,
} from '../types/seaCms';
import {
  db,
  hasStorageBucket,
  isFirebaseConfigured,
  isStagingReadOnly,
  storage,
} from './firebase';
import { stripUndefined } from './firestoreUtils';

const META_DOC_ID = 'current';
const PUBLISHED_META_COLLECTION = 'seaPublishedMeta';
const PUBLISHED_SECTIONS_COLLECTION = 'seaPublishedSections';
const DRAFT_META_COLLECTION = 'seaDraftMeta';
const DRAFT_SECTIONS_COLLECTION = 'seaDraftSections';
const AUDIT_LOGS_COLLECTION = 'seaAuditLogs';

export const MAX_SEA_IMAGE_BYTES = 10 * 1024 * 1024;

function toFirestoreDoc<T>(obj: T): Record<string, unknown> {
  return stripUndefined(obj as unknown as Record<string, unknown>);
}

export function assertSeaCmsWritable(operation: string): void {
  if (isStagingReadOnly) {
    throw new Error(
      `[STAGING READ-ONLY] Operation "${operation}" blocked: staging /testing/ uses synthetic data and never writes to live Firebase or Storage.`
    );
  }
}

function mergeBundleWithSeed(
  seed: SeaDocumentBundle,
  remoteMeta: Partial<SeaCmsMeta> | null,
  remoteSections: Partial<Record<SeaSectionId, SeaSectionRecord>>
): SeaDocumentBundle {
  const mergedSections = { ...seed.sections };
  for (const id of SEA_SECTION_ORDER) {
    const remote = remoteSections[id];
    if (remote) {
      mergedSections[id] = {
        ...seed.sections[id],
        ...remote,
        media: Array.isArray(remote.media) ? remote.media : seed.sections[id].media,
      };
    }
  }

  return {
    meta: {
      ...seed.meta,
      ...(remoteMeta ?? {}),
    },
    sections: mergedSections,
  };
}

export async function loadPublishedSeaBundle(): Promise<SeaDocumentBundle> {
  const seed = createInitialSeaBundle();
  if (!isFirebaseConfigured || !db) {
    return seed;
  }

  try {
    const [metaSnap, sectionsSnap] = await Promise.all([
      getDoc(doc(db, PUBLISHED_META_COLLECTION, META_DOC_ID)),
      getDocs(collection(db, PUBLISHED_SECTIONS_COLLECTION)),
    ]);

    const remoteMeta = metaSnap.exists() ? (metaSnap.data() as Partial<SeaCmsMeta>) : null;
    const remoteSections: Partial<Record<SeaSectionId, SeaSectionRecord>> = {};
    sectionsSnap.forEach((docSnap) => {
      const id = docSnap.id as SeaSectionId;
      remoteSections[id] = { ...(docSnap.data() as SeaSectionRecord), id };
    });

    return mergeBundleWithSeed(seed, remoteMeta, remoteSections);
  } catch {
    return seed;
  }
}

export async function loadDraftSeaBundle(): Promise<SeaDocumentBundle> {
  const seed = createInitialSeaBundle();
  if (!isFirebaseConfigured || !db) {
    return seed;
  }

  try {
    const [draftMetaSnap, draftSectionsSnap] = await Promise.all([
      getDoc(doc(db, DRAFT_META_COLLECTION, META_DOC_ID)),
      getDocs(collection(db, DRAFT_SECTIONS_COLLECTION)),
    ]);

    if (!draftMetaSnap.exists() && draftSectionsSnap.empty) {
      return await loadPublishedSeaBundle();
    }

    const remoteMeta = draftMetaSnap.exists()
      ? (draftMetaSnap.data() as Partial<SeaCmsMeta>)
      : null;
    const remoteSections: Partial<Record<SeaSectionId, SeaSectionRecord>> = {};
    draftSectionsSnap.forEach((docSnap) => {
      const id = docSnap.id as SeaSectionId;
      remoteSections[id] = { ...(docSnap.data() as SeaSectionRecord), id };
    });

    return mergeBundleWithSeed(seed, remoteMeta, remoteSections);
  } catch {
    return await loadPublishedSeaBundle();
  }
}

export async function saveSeaDraftBundle(
  bundle: SeaDocumentBundle,
  actor: { uid: string; email: string },
  summaryHi: string,
  sectionId?: SeaSectionId
): Promise<SeaDocumentBundle> {
  assertSeaCmsWritable('saveSeaDraftBundle');
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase इस वातावरण में कॉन्फ़िगर नहीं है।');
  }

  const now = new Date().toISOString();
  const nextMeta: SeaCmsMeta = {
    ...bundle.meta,
    projectId: 'sea',
    hasUnpublishedChanges: true,
    lastSavedAt: now,
    lastSavedBy: actor.email,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, DRAFT_META_COLLECTION, META_DOC_ID), toFirestoreDoc(nextMeta));

  for (const id of SEA_SECTION_ORDER) {
    const sec: SeaSectionRecord = {
      ...bundle.sections[id],
      updatedAt: now,
      updatedBy: actor.email,
    };
    batch.set(doc(db, DRAFT_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
  }

  const logRef = doc(collection(db, AUDIT_LOGS_COLLECTION));
  const auditEntry: SeaAuditLogEntry = {
    id: logRef.id,
    action: 'save_draft',
    sectionId,
    summaryHi,
    actorUid: actor.uid,
    actorEmail: actor.email,
    timestamp: now,
  };
  batch.set(logRef, toFirestoreDoc(auditEntry));

  await batch.commit();
  return { meta: nextMeta, sections: bundle.sections };
}

export async function publishSeaBundle(
  bundle: SeaDocumentBundle,
  actor: { uid: string; email: string },
  summaryHi = 'सूर्यपुंज एजुकेशनल एकेडमी प्रोफ़ाइल बदलाव प्रकाशित किए गए'
): Promise<SeaDocumentBundle> {
  assertSeaCmsWritable('publishSeaBundle');
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase इस वातावरण में कॉन्फ़िगर नहीं है।');
  }

  const now = new Date().toISOString();
  const nextVersion = (bundle.meta.version || 0) + 1;
  const publishedMeta: SeaCmsMeta = {
    projectId: 'sea',
    version: nextVersion,
    hasUnpublishedChanges: false,
    lastSavedAt: now,
    lastSavedBy: actor.email,
    lastPublishedAt: now,
    lastPublishedBy: actor.email,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, PUBLISHED_META_COLLECTION, META_DOC_ID), toFirestoreDoc(publishedMeta));
  batch.set(doc(db, DRAFT_META_COLLECTION, META_DOC_ID), toFirestoreDoc(publishedMeta));

  for (const id of SEA_SECTION_ORDER) {
    const sec: SeaSectionRecord = {
      ...bundle.sections[id],
      updatedAt: now,
      updatedBy: actor.email,
    };
    batch.set(doc(db, PUBLISHED_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
    batch.set(doc(db, DRAFT_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
  }

  const logRef = doc(collection(db, AUDIT_LOGS_COLLECTION));
  const auditEntry: SeaAuditLogEntry = {
    id: logRef.id,
    action: 'publish',
    summaryHi: `${summaryHi} (संस्करण v${nextVersion})`,
    actorUid: actor.uid,
    actorEmail: actor.email,
    timestamp: now,
  };
  batch.set(logRef, toFirestoreDoc(auditEntry));

  await batch.commit();
  return { meta: publishedMeta, sections: bundle.sections };
}

export async function uploadSeaMedia(
  file: File,
  sectionId: SeaSectionId,
  actor: { uid: string; email: string }
): Promise<{ url: string; storagePath: string }> {
  assertSeaCmsWritable('uploadSeaMedia');
  if (!isFirebaseConfigured || !storage || !hasStorageBucket) {
    throw new Error('Firebase Storage कॉन्फ़िगर नहीं है।');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('केवल इमेज फ़ाइलें (PNG, JPG, WebP) अपलोड की जा सकती हैं।');
  }
  if (file.size > MAX_SEA_IMAGE_BYTES) {
    throw new Error('फ़ाइल का आकार 10 MB से कम होना चाहिए।');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `sea/media/${sectionId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, {
    contentType: file.type,
    customMetadata: {
      projectId: 'sea',
      uploadedBy: actor.email,
      uploadedByUid: actor.uid,
    },
  });
  const url = await getDownloadURL(storageRef);
  return { url, storagePath };
}

export async function deleteSeaMedia(storagePath?: string): Promise<void> {
  assertSeaCmsWritable('deleteSeaMedia');
  if (!storagePath || !isFirebaseConfigured || !storage || !hasStorageBucket) {
    return;
  }
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // File may already be deleted or external
  }
}

export async function listSeaAuditLogs(maxEntries = 20): Promise<SeaAuditLogEntry[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(
      collection(db, AUDIT_LOGS_COLLECTION),
      orderBy('timestamp', 'desc'),
      limit(maxEntries)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as SeaAuditLogEntry),
      id: d.id,
    }));
  } catch {
    return [];
  }
}
