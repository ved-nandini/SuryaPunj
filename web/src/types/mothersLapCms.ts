import type { MediaCropFocus } from './sansthaCms';

export type MothersLapSectionId =
  | 'ml_hero'
  | 'ml_welcome'
  | 'ml_heritage_strip'
  | 'ml_leadership'
  | 'ml_vision_mission'
  | 'ml_distinctive'
  | 'ml_curriculum_model'
  | 'ml_kindergarten_policy'
  | 'ml_holistic_development'
  | 'ml_infrastructure'
  | 'ml_activities_gallery'
  | 'ml_notices_enquiry'
  | 'ml_contact';

export interface MothersLapMediaItem {
  id: string;
  url: string;
  storagePath?: string;
  captionHi: string;
  captionEn?: string;
  altHi: string;
  altEn?: string;
  category?: string;
  cropFocus?: MediaCropFocus;
  order: number;
  uploadedAt?: string;
  uploadedBy?: string;
}

export interface MothersLapLeadershipMessage {
  id: string;
  nameHi: string;
  nameEn: string;
  designationHi: string;
  designationEn: string;
  messageEn: string;
  messageHi: string;
  accentColor: string;
  sourcePageRef: string;
}

export interface MothersLapCurriculumAttribute {
  id: string;
  titleEn: string;
  titleHi: string;
  ring: 'inner' | 'middle' | 'outer';
  descHi: string;
  descEn: string;
  colorClass: string;
}

export interface MothersLapKindergartenPillar {
  id: string;
  tabLabelHi: string;
  tabLabelEn: string;
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  activitiesHi: string[];
  activitiesEn: string[];
}

export interface MothersLapActivityCategory {
  id: string;
  titleEn: string;
  titleHi: string;
  descHi: string;
  descEn: string;
  colorClass: string;
  sourcePageRef: string;
}

export interface MothersLapSectionRecord {
  id: MothersLapSectionId;
  order: number;
  visible: boolean;
  titleHi: string;
  titleEn: string;
  subtitleHi?: string;
  subtitleEn?: string;
  bodyHi: string;
  bodyEn?: string;
  /** Internal reference only — shown exclusively inside Master Admin Editor Mode */
  sourcePageRef: string;
  needsConfirmation?: boolean;
  confirmationNote?: string;
  media: MothersLapMediaItem[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface MothersLapCmsMeta {
  projectId: 'mothers-lap';
  version: number;
  hasUnpublishedChanges: boolean;
  lastSavedAt?: string;
  lastSavedBy?: string;
  lastPublishedAt?: string;
  lastPublishedBy?: string;
}

export interface MothersLapDocumentBundle {
  meta: MothersLapCmsMeta;
  sections: Record<MothersLapSectionId, MothersLapSectionRecord>;
}

export interface MothersLapAuditLogEntry {
  id: string;
  action: 'save_draft' | 'publish' | 'media_upload' | 'media_delete';
  sectionId?: MothersLapSectionId;
  summaryHi: string;
  actorUid: string;
  actorEmail: string;
  timestamp: string;
}
