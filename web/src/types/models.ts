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
  designation?: string;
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
  drawableKey?: string;
  tag: 'meeting' | 'event' | 'announcement' | 'discussion';
  location?: string;
  pinned?: boolean;
  authorName: string;
  createdAt: string;
}

export interface KarmaVideo {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  sourceType: 'youtube' | 'upload';
  withEventFrame: boolean;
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
  contactPhone: string;
  about?: string;
  photoUrl?: string;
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
}

export interface SamajGauravDetails {
  nomineeName: string;
  field: string;
  district: string;
  achievements: string;
  contactPhone: string;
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
  designation?: string;
  assignedSegments: string[];
  segmentRoles?: Record<string, string>;
  staffPermissions?: string[];
  updatedAt: string;
}

export type AttendanceType = 'check_in' | 'check_out';

export interface StaffAttendanceRecord {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  userRole: Exclude<UserRole, 'user'>;
  segmentId: string;
  segmentName: string;
  designation: string;
  attendanceType: AttendanceType;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  locationAddress: string;
  photoUrl: string;
  notes: string;
  createdAt: string;
}

export interface SegmentNotice {
  id: string;
  projectId: string;
  titleHi: string;
  titleEn: string;
  bodyHi: string;
  bodyEn: string;
  location?: string;
  authorUid: string;
  authorName: string;
  authorRole: Exclude<UserRole, 'user'>;
  createdAt: string;
}
