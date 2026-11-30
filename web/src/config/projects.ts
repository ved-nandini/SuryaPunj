export const PROJECT_IDS = {
  KARMA: 'karma',
  SEA: 'sea',
  MOTHERS_LAP: 'mothers-lap',
} as const;

export type ProjectId = (typeof PROJECT_IDS)[keyof typeof PROJECT_IDS];

export type ApprovedFeePaymentMode = 'cash' | 'upi' | 'bank_transfer';

export interface ProjectSettingsFoundation {
  projectId: ProjectId;
  projectNameHi: string;
  projectNameEn: string;
  collectionNamespacePrefix: string;
  educationBoard?: string;
  academicConfig?: {
    boardName: string;
    gradingScaleConfigured: boolean;
    subjectStructureConfigured: boolean;
    examRulesConfigured: boolean;
    notes: string;
  };
  feePaymentConfig?: {
    approvedModes: ApprovedFeePaymentMode[];
    workflow: 'accountant_manual_entry';
    onlineGatewayEnabled: boolean;
    requiresAuditMetadata: boolean;
  };
  enabledModules: Record<string, boolean>;
  branding: {
    primaryColor: string;
    accentColor: string;
    themeKey: string;
  };
  permissionKeys: string[];
}

export const KARMA_PROJECT_FOUNDATION: ProjectSettingsFoundation = {
  projectId: PROJECT_IDS.KARMA,
  projectNameHi: 'कर्मा — क्षत्रिय राजपूत एकता सम्मेलन',
  projectNameEn: 'Karma — Kshatriya Rajput Ekta Sammelan',
  collectionNamespacePrefix: 'karma',
  enabledModules: {
    feed: true,
    videos: true,
    forms: true,
    directory: true,
    payments: true,
    attendance: true,
  },
  branding: {
    primaryColor: '#b45309',
    accentColor: '#991b1b',
    themeKey: 'karma-saffron',
  },
  permissionKeys: ['attendance', 'admissions_forms', 'notices_feed', 'reports_records'],
};

export const SEA_PROJECT_FOUNDATION: ProjectSettingsFoundation = {
  projectId: PROJECT_IDS.SEA,
  projectNameHi: 'सूर्यापुंज एजुकेशनल एकेडमी',
  projectNameEn: 'Surya Punj Educational Academy',
  collectionNamespacePrefix: 'sea',
  educationBoard: 'MP Board',
  academicConfig: {
    boardName: 'MP Board',
    gradingScaleConfigured: false,
    subjectStructureConfigured: false,
    examRulesConfigured: false,
    notes:
      'Phase 1 placeholder: MP Board academic structure, grading scale, and exam rules await verified school specification in a later phase.',
  },
  feePaymentConfig: {
    approvedModes: ['cash', 'upi', 'bank_transfer'],
    workflow: 'accountant_manual_entry',
    onlineGatewayEnabled: false,
    requiresAuditMetadata: true,
  },
  enabledModules: {
    staffAttendance: true,
    notices: true,
    enquiries: true,
    academics: false,
    fees: false,
    admissions: false,
  },
  branding: {
    primaryColor: '#1e3a8a',
    accentColor: '#1d4ed8',
    themeKey: 'sea-academic',
  },
  permissionKeys: [
    'attendance',
    'academics_classes',
    'admissions_forms',
    'notices_feed',
    'reports_records',
  ],
};

export const MOTHERS_LAP_PROJECT_FOUNDATION: ProjectSettingsFoundation = {
  projectId: PROJECT_IDS.MOTHERS_LAP,
  projectNameHi: 'मदर्स लैप इंटरनेशनल स्कूल',
  projectNameEn: "Mother's Lap International School",
  collectionNamespacePrefix: 'mothersLap',
  enabledModules: {
    staffAttendance: true,
    notices: true,
    enquiries: true,
    academics: false,
  },
  branding: {
    primaryColor: '#be185d',
    accentColor: '#7e22ce',
    themeKey: 'mothers-lap-playful',
  },
  permissionKeys: [
    'attendance',
    'academics_classes',
    'admissions_forms',
    'notices_feed',
    'reports_records',
  ],
};

export const PROJECT_FOUNDATIONS: Record<string, ProjectSettingsFoundation> = {
  [PROJECT_IDS.KARMA]: KARMA_PROJECT_FOUNDATION,
  [PROJECT_IDS.SEA]: SEA_PROJECT_FOUNDATION,
  [PROJECT_IDS.MOTHERS_LAP]: MOTHERS_LAP_PROJECT_FOUNDATION,
};
