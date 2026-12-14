export type Language = 'hi' | 'en';

export type UserRole = 'user' | 'staff' | 'admin' | 'master_admin';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export type SubmissionType =
  | 'matrimonial'
  | 'meritorious_student'
  | 'samaj_gaurav'
  | 'enquiry';

export type SubmitterRelation = 'self' | 'father' | 'mother' | 'relative';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  assignedSegments: string[];
  segmentRoles?: Record<string, string>;
  staffPermissions?: string[];
  karmaDirectoryPaid: boolean;
  language: Language;
  createdAt: string;
  phone?: string;
  state?: string;
  district?: string;
  city?: string;
  fullAddress?: string;
  interestedSegment?: string;
  onboardingCompleted?: boolean;
  likedProfileIds?: string[];
}

export interface OrganizationSegment {
  id: string;
  order: number;
  featured?: boolean;
  clickable: boolean;
  route?: string;
  externalUrl?: string;
  logo?: string | null;
  nameHi: string;
  nameEn: string;
  locationHi: string;
  locationEn: string;
  categoryHi: string;
  categoryEn: string;
  taglineHi: string;
  taglineEn: string;
}

export interface KarmaFeedPost {
  id: string;
  titleHi: string;
  titleEn: string;
  bodyHi: string;
  bodyEn: string;
  imageUrl?: string;
  imageUrls?: string[];
  drawableKey?: string;
  postFormat?: 'post' | 'story' | 'reel' | 'library';
  aspectRatio?: '1:1' | '4:5' | '9:16';
  videoUrl?: string;
  videoSourceType?: 'youtube' | 'upload';
  tag: 'meeting' | 'event' | 'announcement' | 'discussion';
  location?: string;
  pinned?: boolean;
  authorName: string;
  createdAt: string;
  programId?: string;
  programTitleHi?: string;
  programTitleEn?: string;
  eventDateIso?: string;
  notifyEnabled?: boolean;
}

export interface KarmaVideo {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  sourceType: 'youtube' | 'upload';
  aspectRatio?: '9:16' | '16:9';
  withEventFrame: boolean;
  programId?: string;
  programTitleHi?: string;
  programTitleEn?: string;
  eventDateIso?: string;
  showInHomeFeed?: boolean;
  uploadedByUid: string;
  uploadedByName: string;
  uploaderRole: UserRole;
  status: ModerationStatus;
  createdAt: string;
}

export interface MatrimonialDetails {
  serialNo?: string;
  submittedByRelation: SubmitterRelation;
  gender: 'groom' | 'bride';
  candidateName: string;
  dobOrAge: string;
  height: string;
  complexion?: string;
  education: string;
  occupation: string;
  gotraOrKul: string;
  mamaGotra?: string;
  monthlyIncome?: string;
  fatherName: string;
  motherName: string;
  cityState: string;
  state?: string;
  district?: string;
  contactPhone: string;
  about?: string;
  photoUrl?: string;
  galleryUrls?: string[];
}

export interface KarmaHonourRecord {
  id: string;
  category: 'medhavi' | 'samaj_gaurav';
  year: number;
  bookletOrder: number;
  nameHi: string;
  nameEn: string;
  className?: '10th' | '12th';
  percentage?: number;
  schoolOrFieldHi?: string;
  district?: string;
  designationHi?: string;
  designationEn?: string;
  isCouple?: boolean;
  photoUrl?: string;
  galleryUrls?: string[];
  deleted?: boolean;
  updatedAt?: string;
  updatedByUid?: string;
}

export interface StudentAwardDetails {
  studentName: string;
  className: '10th' | '12th';
  percentage: number;
  schoolName: string;
  district: string;
  parentName: string;
  contactPhone: string;
  marksheetUrl?: string;
  photoUrl?: string;
}

export interface SamajGauravDetails {
  nomineeName: string;
  field: string;
  district: string;
  achievements: string;
  contactPhone: string;
  photoUrl?: string;
}

export interface GeneralEnquiryDetails {
  fullName: string;
  phone: string;
  city: string;
  interest: string;
  message: string;
}

export interface KarmaSubmission {
  id: string;
  refCode: string;
  formType: SubmissionType;
  submittedByUid: string;
  submittedByEmail: string;
  submittedByName: string;
  status: ModerationStatus;
  adminNote?: string;
  createdAt: string;
  pendingSync?: boolean;
  matrimonial?: MatrimonialDetails;
  studentAward?: StudentAwardDetails;
  samajGaurav?: SamajGauravDetails;
  enquiry?: GeneralEnquiryDetails;
}

export interface KarmaPayment {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  amount: number;
  utrNumber: string;
  screenshotUrl: string;
  status: ModerationStatus;
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  pendingSync?: boolean;
}

export interface AppKarmaConfig {
  upiId: string;
  upiName: string;
  qrImageUrl: string;
  directoryFeeInr: number;
  eventDateIso: string;
  venueHi: string;
  venueEn: string;
  helplineNumbers: string[];
}

export interface AdminRoleAssignment {
  email: string;
  role: UserRole;
  assignedSegments: string[];
  updatedAt: string;
}

export type ProfileUpdateLinkStatus =
  | 'active'
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'expired';

export interface KarmaProfileUpdateLink {
  id: string;
  token: string;
  submissionId: string;
  refCode: string;
  maxOpens: number;
  openCount: number;
  status: ProfileUpdateLinkStatus;
  candidateSnapshot: MatrimonialDetails;
  updatedMatrimonial?: MatrimonialDetails;
  submittedPhotoUrls?: string[];
  selectedPrimaryPhotoIndex?: number;
  changeNote?: string;
  createdAt: string;
  createdByUid: string;
  createdByName: string;
  lastOpenedAt?: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedByEmail?: string;
}
