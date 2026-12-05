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
import { createInitialSansthaBundle, SANSTHA_SECTION_ORDER } from '../data/sansthaAboutSeed';
import type {
  SansthaAuditLogEntry,
  SansthaCmsMeta,
  SansthaDocumentBundle,
  SansthaSectionId,
  SansthaSectionRecord,
} from '../types/sansthaCms';
import {
  db,
  hasStorageBucket,
  isFirebaseConfigured,
  isStagingReadOnly,
  storage,
} from './firebase';
import { stripUndefined } from './firestoreUtils';

const META_DOC_ID = 'current';
const PUBLISHED_META_COLLECTION = 'sansthaPublishedMeta';
const PUBLISHED_SECTIONS_COLLECTION = 'sansthaPublishedSections';
const DRAFT_META_COLLECTION = 'sansthaDraftMeta';
const DRAFT_SECTIONS_COLLECTION = 'sansthaDraftSections';
const AUDIT_LOGS_COLLECTION = 'sansthaAuditLogs';

export const MAX_SANSTHA_IMAGE_BYTES = 10 * 1024 * 1024;

function toFirestoreDoc<T>(obj: T): Record<string, unknown> {
  return stripUndefined(obj as unknown as Record<string, unknown>);
}

export function assertSansthaCmsWritable(operation: string): void {
  if (isStagingReadOnly) {
    throw new Error(
      `[STAGING READ-ONLY] Operation "${operation}" blocked: staging /testing/ uses synthetic data and never writes to live Firebase or Storage.`
    );
  }
}

function mergeBundleWithSeed(
  seed: SansthaDocumentBundle,
  remoteMeta: Partial<SansthaCmsMeta> | null,
  remoteSections: Partial<Record<SansthaSectionId, SansthaSectionRecord>>
): SansthaDocumentBundle {
  const mergedSections = { ...seed.sections };
  for (const id of SANSTHA_SECTION_ORDER) {
    const remote = remoteSections[id];
    if (remote) {
      mergedSections[id] = {
        ...seed.sections[id],
        ...remote,
        media: Array.isArray(remote.media) ? remote.media : seed.sections[id].media,
        structuredData: remote.structuredData
          ? { ...(seed.sections[id].structuredData ?? {}), ...remote.structuredData }
          : seed.sections[id].structuredData,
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

export async function loadPublishedSansthaBundle(): Promise<SansthaDocumentBundle> {
  const seed = createInitialSansthaBundle();
  if (!isFirebaseConfigured || !db) {
    return seed;
  }

  try {
    const [metaSnap, sectionsSnap] = await Promise.all([
      getDoc(doc(db, PUBLISHED_META_COLLECTION, META_DOC_ID)),
      getDocs(collection(db, PUBLISHED_SECTIONS_COLLECTION)),
    ]);

    const remoteMeta = metaSnap.exists() ? (metaSnap.data() as Partial<SansthaCmsMeta>) : null;
    const remoteSections: Partial<Record<SansthaSectionId, SansthaSectionRecord>> = {};
    sectionsSnap.forEach((docSnap) => {
      const id = docSnap.id as SansthaSectionId;
      remoteSections[id] = { ...(docSnap.data() as SansthaSectionRecord), id };
    });

    return mergeBundleWithSeed(seed, remoteMeta, remoteSections);
  } catch {
    return seed;
  }
}

export async function loadDraftSansthaBundle(): Promise<SansthaDocumentBundle> {
  const published = await loadPublishedSansthaBundle();
  if (!isFirebaseConfigured || !db) {
    return published;
  }

  try {
    const [metaSnap, sectionsSnap] = await Promise.all([
      getDoc(doc(db, DRAFT_META_COLLECTION, META_DOC_ID)),
      getDocs(collection(db, DRAFT_SECTIONS_COLLECTION)),
    ]);

    const remoteMeta = metaSnap.exists() ? (metaSnap.data() as Partial<SansthaCmsMeta>) : null;
    const remoteSections: Partial<Record<SansthaSectionId, SansthaSectionRecord>> = {};
    sectionsSnap.forEach((docSnap) => {
      const id = docSnap.id as SansthaSectionId;
      remoteSections[id] = { ...(docSnap.data() as SansthaSectionRecord), id };
    });

    return mergeBundleWithSeed(published, remoteMeta, remoteSections);
  } catch {
    return published;
  }
}

export async function saveSansthaDraftBundle(
  bundle: SansthaDocumentBundle,
  actor: { uid: string; email: string },
  summary = 'Updated Sanstha draft content',
  sectionId?: SansthaSectionId
): Promise<SansthaDocumentBundle> {
  assertSansthaCmsWritable('saveSansthaDraftBundle');
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured for saving drafts.');
  }

  const now = new Date().toISOString();
  const nextMeta: SansthaCmsMeta = {
    ...bundle.meta,
    draftUpdatedAt: now,
    draftUpdatedBy: actor.email,
    hasUnpublishedChanges: true,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, DRAFT_META_COLLECTION, META_DOC_ID), toFirestoreDoc(nextMeta), { merge: true });

  const targetIds = sectionId ? [sectionId] : SANSTHA_SECTION_ORDER;
  const nextSections = { ...bundle.sections };
  for (const id of targetIds) {
    const updatedSection: SansthaSectionRecord = {
      ...bundle.sections[id],
      updatedAt: now,
      updatedBy: actor.email,
    };
    nextSections[id] = updatedSection;
    batch.set(doc(db, DRAFT_SECTIONS_COLLECTION, id), toFirestoreDoc(updatedSection), { merge: true });
  }

  const auditId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const auditEntry: SansthaAuditLogEntry = {
    id: auditId,
    action: sectionId ? 'edit_section' : 'save_draft',
    actorUid: actor.uid,
    actorEmail: actor.email,
    ...(sectionId ? { sectionId } : {}),
    summary,
    timestamp: now,
  };
  batch.set(doc(db, AUDIT_LOGS_COLLECTION, auditId), toFirestoreDoc(auditEntry));

  await batch.commit();
  return { meta: nextMeta, sections: nextSections };
}

export async function publishSansthaBundle(
  bundle: SansthaDocumentBundle,
  actor: { uid: string; email: string },
  summary = 'Published Sanstha About page updates'
): Promise<SansthaDocumentBundle> {
  assertSansthaCmsWritable('publishSansthaBundle');
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured for publishing.');
  }

  const now = new Date().toISOString();
  const nextVersion = (bundle.meta.version || 1) + 1;
  const nextMeta: SansthaCmsMeta = {
    ...bundle.meta,
    version: nextVersion,
    publishedAt: now,
    publishedBy: actor.email,
    draftUpdatedAt: now,
    draftUpdatedBy: actor.email,
    hasUnpublishedChanges: false,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, PUBLISHED_META_COLLECTION, META_DOC_ID), toFirestoreDoc(nextMeta), { merge: true });
  batch.set(doc(db, DRAFT_META_COLLECTION, META_DOC_ID), toFirestoreDoc(nextMeta), { merge: true });

  const nextSections = { ...bundle.sections };
  for (const id of SANSTHA_SECTION_ORDER) {
    const sec: SansthaSectionRecord = {
      ...bundle.sections[id],
      updatedAt: now,
      updatedBy: actor.email,
    };
    nextSections[id] = sec;
    batch.set(doc(db, PUBLISHED_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
    batch.set(doc(db, DRAFT_SECTIONS_COLLECTION, id), toFirestoreDoc(sec));
  }

  const auditId = `pub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const auditEntry: SansthaAuditLogEntry = {
    id: auditId,
    action: 'publish',
    actorUid: actor.uid,
    actorEmail: actor.email,
    summary: `${summary} (v${nextVersion})`,
    timestamp: now,
  };
  batch.set(doc(db, AUDIT_LOGS_COLLECTION, auditId), toFirestoreDoc(auditEntry));

  await batch.commit();
  return { meta: nextMeta, sections: nextSections };
}

export async function uploadSansthaMedia(
  file: File,
  sectionId: SansthaSectionId,
  actor: { uid: string; email: string }
): Promise<{ url: string; storagePath: string }> {
  assertSansthaCmsWritable('uploadSansthaMedia');
  if (!file.type.startsWith('image/')) {
    throw new Error('केवल छवि फ़ाइलें (JPG, PNG, WebP) ही अपलोड की जा सकती हैं।');
  }
  if (file.size > MAX_SANSTHA_IMAGE_BYTES) {
    throw new Error('छवि फ़ाइल का आकार 10 MB से कम होना चाहिए।');
  }
  if (!isFirebaseConfigured || !hasStorageBucket || !storage || !db) {
    throw new Error('Firebase Storage सक्रिय नहीं है।');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `sanstha/media/${sectionId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const url = await getDownloadURL(storageRef);

  const now = new Date().toISOString();
  const auditId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const batch = writeBatch(db);
  batch.set(
    doc(db, AUDIT_LOGS_COLLECTION, auditId),
    stripUndefined({
      id: auditId,
      action: 'upload_media',
      actorUid: actor.uid,
      actorEmail: actor.email,
      sectionId,
      summary: `Uploaded media "${safeName}" to section "${sectionId}"`,
      timestamp: now,
    })
  );
  await batch.commit();

  return { url, storagePath };
}

export async function deleteSansthaMedia(
  storagePath: string | undefined,
  sectionId: SansthaSectionId,
  actor: { uid: string; email: string }
): Promise<void> {
  assertSansthaCmsWritable('deleteSansthaMedia');
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured.');
  }
  if (storage && storagePath) {
    try {
      await deleteObject(ref(storage, storagePath));
    } catch {
      // Ignore missing remote object during cleanup
    }
  }
  const now = new Date().toISOString();
  const auditId = `del_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const batch = writeBatch(db);
  batch.set(
    doc(db, AUDIT_LOGS_COLLECTION, auditId),
    stripUndefined({
      id: auditId,
      action: 'delete_media',
      actorUid: actor.uid,
      actorEmail: actor.email,
      sectionId,
      summary: `Removed media (${storagePath || 'external'}) from "${sectionId}"`,
      timestamp: now,
    })
  );
  await batch.commit();
}

export async function listSansthaAuditLogs(maxItems = 25): Promise<SansthaAuditLogEntry[]> {
  if (!isFirebaseConfigured || !db) {
    return [];
  }
  try {
    const q = query(
      collection(db, AUDIT_LOGS_COLLECTION),
      orderBy('timestamp', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SansthaAuditLogEntry);
  } catch {
    return [];
  }
}
