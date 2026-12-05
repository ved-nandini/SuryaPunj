export type SansthaSectionId =
  | 'hero'
  | 'prastavana'
  | 'pitrupurush'
  | 'sankalp'
  | 'vision_mission'
  | 'guru_ashirvachan'
  | 'leadership_messages'
  | 'projects_overview'
  | 'activities'
  | 'media_coverage'
  | 'timeline'
  | 'contact';

export type MediaCropFocus = 'center' | 'top' | 'bottom' | 'left' | 'right';

export interface SansthaMediaItem {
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

export interface ElderProfile {
  id: string;
  roleTitleHi: string;
  roleTitleEn: string;
  nameHi: string;
  nameEn: string;
  photoSlotLabelHi: string;
  sourcePageRef: string;
}

export interface SankalpNode {
  id: string;
  labelHi: string;
  labelEn: string;
  level: 'foundation' | 'culture' | 'humanity' | 'branch' | 'apex';
}

export interface OfficerMessage {
  id: string;
  nameHi: string;
  nameEn: string;
  designationHi: string;
  designationEn: string;
  sanskritVerseHi: string;
  messageHi: string;
  sourcePageRef: string;
  photoSlotLabelHi: string;
}

export interface WelfareActivityItem {
  id: string;
  titleHi: string;
  titleEn: string;
  categoryHi: string;
  descriptionHi: string;
  highlightsHi: string[];
  sourcePageRef: string;
  needsConfirmation?: boolean;
}

export interface PressClippingItem {
  id: string;
  outletHi: string;
  dateText: string;
  headlineHi: string;
  summaryHi: string;
  sourcePageRef: string;
}

export interface TimelineEventItem {
  id: string;
  dateLabelHi: string;
  titleHi: string;
  descriptionHi: string;
  sourcePageRef: string;
}

export interface SansthaOfficeInfo {
  id: string;
  labelHi: string;
  labelEn: string;
  addressHi: string;
}

export interface SansthaSectionRecord {
  id: SansthaSectionId;
  order: number;
  visible: boolean;
  titleHi: string;
  titleEn: string;
  subtitleHi?: string;
  subtitleEn?: string;
  bodyHi: string;
  bodyEn?: string;
  sourcePageRef: string;
  needsConfirmation?: boolean;
  confirmationNote?: string;
  media: SansthaMediaItem[];
  structuredData?: Record<string, unknown>;
  updatedAt?: string;
  updatedBy?: string;
}

export interface SansthaCmsMeta {
  orgNameHi: string;
  orgNameEn: string;
  invocationHi: string;
  regNumber: string;
  estDateHi: string;
  estYear: string;
  mottoHi: string;
  mottoEn: string;
  pillars: Array<{ id: string; labelHi: string; labelEn: string }>;
  version: number;
  publishedAt?: string;
  publishedBy?: string;
  draftUpdatedAt?: string;
  draftUpdatedBy?: string;
  hasUnpublishedChanges?: boolean;
}

export interface SansthaDocumentBundle {
  meta: SansthaCmsMeta;
  sections: Record<SansthaSectionId, SansthaSectionRecord>;
}

export interface SansthaAuditLogEntry {
  id: string;
  action: 'save_draft' | 'publish' | 'upload_media' | 'delete_media' | 'reorder_media' | 'edit_section';
  actorUid: string;
  actorEmail: string;
  sectionId?: SansthaSectionId;
  summary: string;
  timestamp: string;
}
