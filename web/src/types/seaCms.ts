import type { MediaCropFocus } from './sansthaCms';

export type SeaSectionId =
  | 'sea_hero'
  | 'sea_pitrupurush'
  | 'sea_guru_ashirvachan'
  | 'sea_welcome_values'
  | 'sea_vision_mission'
  | 'sea_leadership'
  | 'sea_four_pillars'
  | 'sea_curriculum'
  | 'sea_distinctive'
  | 'sea_principles'
  | 'sea_academic_wings'
  | 'sea_facilities_features'
  | 'sea_sports_ncc_shooting'
  | 'sea_board_results'
  | 'sea_science_activities'
  | 'sea_media_coverage'
  | 'sea_notices_enquiry'
  | 'sea_contact';

export interface SeaMediaItem {
  id: string;
  url: string;
  storagePath?: string;
  captionHi: string;
  captionEn?: string;
  altHi: string;
  altEn?: string;
  cropFocus?: MediaCropFocus;
  order: number;
  uploadedAt?: string;
  uploadedBy?: string;
}

export interface SeaPatronProfile {
  id: string;
  roleTitleHi: string;
  roleTitleEn: string;
  nameHi: string;
  nameEn: string;
  sourcePageRef: string;
}

export interface SeaValueAttribute {
  id: string;
  labelEn: string;
  labelHi: string;
}

export interface SeaLeadershipMessage {
  id: string;
  nameHi: string;
  nameEn: string;
  designationHi: string;
  designationEn: string;
  quoteHi?: string;
  quoteEn?: string;
  messageHi: string;
  messageEn: string;
  sourcePageRef: string;
}

export interface SeaPillarItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionHi: string;
  descriptionEn: string;
}

export interface SeaPrincipleItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
}

export interface SeaAcademicWing {
  id: 'pre_primary' | 'primary' | 'middle' | 'senior';
  badgeEn: string;
  badgeHi: string;
  titleEn: string;
  titleHi: string;
  taglineEn: string;
  taglineHi: string;
  descriptionEn: string;
  descriptionHi: string;
  highlightsHi: string[];
  highlightsEn: string[];
  sourcePageRef: string;
}

export interface SeaTopperStudent {
  id: string;
  rank: number;
  nameHi: string;
  nameEn: string;
  percentage: string;
  distinctionHi?: string;
  distinctionEn?: string;
}

export interface SeaBoardResultYear {
  year: string;
  introHi: string;
  introEn: string;
  class12: SeaTopperStudent[];
  class10: SeaTopperStudent[];
}

export interface SeaPressClipping {
  id: string;
  outletHi: string;
  dateText: string;
  headlineHi: string;
  summaryHi: string;
  sourcePageRef: string;
  needsConfirmation?: boolean;
}

export interface SeaSectionRecord {
  id: SeaSectionId;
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
  media: SeaMediaItem[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface SeaCmsMeta {
  projectId: 'sea';
  version: number;
  hasUnpublishedChanges: boolean;
  lastSavedAt?: string;
  lastSavedBy?: string;
  lastPublishedAt?: string;
  lastPublishedBy?: string;
}

export interface SeaDocumentBundle {
  meta: SeaCmsMeta;
  sections: Record<SeaSectionId, SeaSectionRecord>;
}

export interface SeaAuditLogEntry {
  id: string;
  action: 'save_draft' | 'publish' | 'media_upload' | 'media_delete';
  sectionId?: SeaSectionId;
  summaryHi: string;
  actorUid: string;
  actorEmail: string;
  timestamp: string;
}
