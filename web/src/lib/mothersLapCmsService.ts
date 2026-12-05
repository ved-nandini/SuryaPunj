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
import {
  createInitialMothersLapBundle,
  MOTHERS_LAP_SECTION_ORDER,
} from '../data/mothersLapProfileSeed';
import type {
  MothersLapAuditLogEntry,
  MothersLapCmsMeta,
  MothersLapDocumentBundle,
  MothersLapSectionId,
  MothersLapSectionRecord,
} from '../types/mothersLapCms';
import {
  db,
  hasStorageBucket,
  isFirebaseConfigured,
  isStagingReadOnly,
  storage,
} from './firebase';
import { stripUndefined } from './firestoreUtils';

const META_DOC_ID = 'current';
const PUBLISHED_META_COLLECTION = 'mothersLapPublishedMeta';
const PUBLISHED_SECTIONS_COLLECTION = 'mothersLapPublishedSections';
const DRAFT_META_COLLECTION = 'mothersLapDraftMeta';
const DRAFT_SECTIONS_COLLECTION = 'mothersLapDraftSections';
const AUDIT_LOGS_COLLECTION = 'mothersLapAuditLogs';

export const MAX_MOTHERS_LAP_IMAGE_BYTES = 10 * 1024 * 1024;

function toFirestoreDoc<T>(obj: T): Record<string, unknown> {
  return stripUndefined(obj as unknown as Record<string, unknown>);
}

export function assertMothersLapCmsWritable(operation: string): void {
  if (isStagingReadOnly) {
    throw new Error(
      `[STAGING READ-ONLY] Operation "${operation}" blocked: staging /testing/ uses synthetic data and never writes to live Firebase or Storage.`
    );
  }
}

function mergeBundleWithSeed(
  seed: MothersLapDocumentBundle,
  remoteMeta: Partial<MothersLapCmsMeta> | null,
  remoteSections: Partial<Record<MothersLapSectionId, MothersLapSectionRecord>>
): MothersLapDocumentBundle {
  const mergedSections = { ...seed.sections };
  for (const id of MOTHERS_LAP_SECTION_ORDER) {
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

export async function loadPublishedMothersLapBundle(): Promise<MothersLapDocumentBundle> {
  const seed = createInitialMothersLapBundle();
  if (!isFirebaseConfigured || !db) {
    return seed;
  }

  try {
    const [metaSnap, sectionsSnap] = await Promise.all([
      getDoc(doc(db, PUBLISHED_META_COLLECTION, META_DOC_ID)),
      getDocs(collection(db, PUBLISHED_SECTIONS_COLLECTION)),
    ]);

    const remoteMeta = metaSnap.exists()
      ? (metaSnap.data() as Partial<MothersLapCmsMeta>)
      : null;
    const remoteSections: Partial<Record<MothersLapSectionId, MothersLapSectionRecord>> = {};
    sectionsSnap.forEach((docSnap) => {
      const id = docSnap.id as MothersLapSectionId;
      remoteSections[id] = { ...(docSnap.data() as MothersLapSectionRecord), id };
    });

    return mergeBundleWithSeed(seed, remoteMeta, remoteSections);
  } catch {
    return seed;
  }
}

export async function loadDraftMothersLapBundle(): Promise<MothersLapDocumentBundle> {
  const seed = createInitialMothersLapBundle();
  if (!isFirebaseConfigured || !db) {
    return seed;
  }

  try {
    const [draftMetaSnap, draftSectionsSnap] = await Promise.all([
      getDoc(doc(db, DRAFT_META_COLLECTION, META_DOC_ID)),
      getDocs(collection(db, DRAFT_SECTIONS_COLLECTION)),
    ]);

    if (!draftMetaSnap.exists() && draftSectionsSnap.empty) {
      return await loadPublishedMothersLapBundle();
    }

    const remoteMeta = draftMetaSnap.exists()
      ? (draftMetaSnap.data() as Partial<MothersLapCmsMeta>)
      : null;
    const remoteSections: Partial<Record<MothersLapSectionId, MothersLapSectionRecord>> = {};
    draftSectionsSnap.forEach((docSnap) => {
      const id = docSnap.id as MothersLapSectionId;
      remoteSections[id] = { ...(docSnap.data() as MothersLapSectionRecord), id };
    });

    return mergeBundleWithSeed(seed, remoteMeta, remoteSections);
  } catch {
    return await loadPublishedMothersLapBundle();
  }
}

export async function saveMothersLapDraftBundle(
  bundle: MothersLapDocumentBundle,
  actor: { uid: string; email: string },
  summaryHi: string,
  sectionId?: MothersLapSectionId
): Promise<MothersLapDocumentBundle> {
  assertMothersLapCmsWritable('saveMothersLapDraftBundle');
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase इस वातावरण में कॉन्फ़िगर नहीं है।');
  }

  const now = new Date().toISOString();
  const nextMeta: MothersLapCmsMeta = {
    ...bundle.meta,
    projectId: 'mothers-lap',
    hasUnpublishedChanges: true,
    lastSavedAt: now,
    lastSavedBy: actor.email,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, DRAFT_META_COLLECTION, META_DOC_ID), toFirestoreDoc(nextMeta));

  for (const id of MOTHERS_LAP_SECTION_ORDER) {
    const sec: MothersLapSectionRecord = {
      ...bundle.sections[id],
      updatedAt: now,
      updatedBy: actor.email,
    };
    batch.set(doc(db, DRAFT_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
  }

  const logRef = doc(collection(db, AUDIT_LOGS_COLLECTION));
  const auditEntry: MothersLapAuditLogEntry = {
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

export async function publishMothersLapBundle(
  bundle: MothersLapDocumentBundle,
  actor: { uid: string; email: string },
  summaryHi = "Mother's Lap प्रोफ़ाइल बदलाव प्रकाशित किए गए"
): Promise<MothersLapDocumentBundle> {
  assertMothersLapCmsWritable('publishMothersLapBundle');
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase इस वातावरण में कॉन्फ़िगर नहीं है।');
  }

  const now = new Date().toISOString();
  const nextVersion = (bundle.meta.version || 0) + 1;
  const publishedMeta: MothersLapCmsMeta = {
    projectId: 'mothers-lap',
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

  for (const id of MOTHERS_LAP_SECTION_ORDER) {
    const sec: MothersLapSectionRecord = {
      ...bundle.sections[id],
      updatedAt: now,
      updatedBy: actor.email,
    };
    batch.set(doc(db, PUBLISHED_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
    batch.set(doc(db, DRAFT_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
  }

  const logRef = doc(collection(db, AUDIT_LOGS_COLLECTION));
  const auditEntry: MothersLapAuditLogEntry = {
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

export async function uploadMothersLapMedia(
  file: File,
  sectionId: MothersLapSectionId,
  actor: { uid: string; email: string }
): Promise<{ url: string; storagePath: string }> {
  assertMothersLapCmsWritable('uploadMothersLapMedia');
  if (!isFirebaseConfigured || !storage || !hasStorageBucket) {
    throw new Error('Firebase Storage कॉन्फ़िगर नहीं है।');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('केवल इमेज फ़ाइलें (PNG, JPG, WebP) अपलोड की जा सकती हैं।');
  }
  if (file.size > MAX_MOTHERS_LAP_IMAGE_BYTES) {
    throw new Error('फ़ाइल का आकार 10 MB से कम होना चाहिए।');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `mothers-lap/media/${sectionId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, {
    contentType: file.type,
    customMetadata: {
      projectId: 'mothers-lap',
      uploadedBy: actor.email,
      uploadedByUid: actor.uid,
    },
  });
  const url = await getDownloadURL(storageRef);
  return { url, storagePath };
}

export async function deleteMothersLapMedia(storagePath?: string): Promise<void> {
  assertMothersLapCmsWritable('deleteMothersLapMedia');
  if (!storagePath || !isFirebaseConfigured || !storage || !hasStorageBucket) {
    return;
  }
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Ignore if already deleted
  }
}

export async function listMothersLapAuditLogs(
  maxEntries = 20
): Promise<MothersLapAuditLogEntry[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(
      collection(db, AUDIT_LOGS_COLLECTION),
      orderBy('timestamp', 'desc'),
      limit(maxEntries)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as MothersLapAuditLogEntry),
      id: d.id,
    }));
  } catch {
    return [];
  }
}
