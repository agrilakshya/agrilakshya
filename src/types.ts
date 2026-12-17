export type SubjectCode = 'GK' | 'ENGLISH' | 'QUANT' | 'AGRICULTURE';

export type TestFormat = 'FULL_LENGTH' | 'SECTIONAL';
export type SubjectFilter = 'ALL' | SubjectCode;
export type AccessType = 'free' | 'paid';
export type ExamLanguage = 'en' | 'hi';

export interface MockTest {
  id: string;
  title: string;
  titleHi: string;
  subtitle: string;
  examTarget: 'T3_T4_PRELIMS';
  testFormat: TestFormat;
  subjectFilter: SubjectFilter;
  durationMinutes: number;
  totalQuestions: number;
  marksPerQuestion: number;
  negativeMarking: number;
  accessType: AccessType;
  priceInr: number;
  isPublished: boolean;
  orderIndex: number;
  source?: 'starter' | 'cloud';
  createdBy?: string;
}

export interface TestQuestion {
  id: string;
  index: number;
  subject: SubjectCode;
  topic: string;
  questionEn: string;
  questionHi: string;
  optionsEn: [string, string, string, string];
  optionsHi: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationEn: string;
  explanationHi: string;
}

export interface PortalConfig {
  instituteName: string;
  tagline: string;
  whatsappUrl: string;
  telegramUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  contactEmail: string;
  announcementText: string;
  paymentsEnabled: boolean;
  upiId: string;
  upiPayeeName: string;
  razorpayLink: string;
  paymentInstructions: string;
}

export interface TestEnrollment {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  testId: string;
  testTitle: string;
  amountInr: number;
  utrReference: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export interface SectionResultSummary {
  subject: SubjectCode;
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  marks: number;
  maxMarks: number;
}

export interface TestAttemptResult {
  id: string;
  userId: string;
  studentName: string;
  testId: string;
  testTitle: string;
  score: number;
  maxMarks: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  accuracyPercent: number;
  timeSpentSeconds: number;
  sectionSummary: Record<string, SectionResultSummary>;
  answers?: Record<string, number>;
  createdAtMs: number;
}

export type PaletteStatus =
  | 'not_visited'
  | 'not_answered'
  | 'answered'
  | 'marked'
  | 'answered_marked';

export const SUBJECT_LABELS: Record<SubjectCode, { en: string; hi: string; short: string }> = {
  GK: { en: 'General Knowledge', hi: 'सामान्य ज्ञान', short: 'GK' },
  ENGLISH: { en: 'General English', hi: 'सामान्य अंग्रेज़ी', short: 'English' },
  QUANT: { en: 'Quantitative Aptitude', hi: 'संख्यात्मक अभियोग्यता', short: 'Quant' },
  AGRICULTURE: { en: 'General Agriculture', hi: 'सामान्य कृषि', short: 'Agriculture' },
};

export const ADMIN_EMAIL = 'hariomkumar2425@gmail.com';
export const LOGO_PATH = '/assets/aistudio/WhatsApp_Image_2026-12-17_at_3.59.56_PM_773e8a5e.jpeg';

export const DEFAULT_PORTAL_CONFIG: PortalConfig = {
  instituteName: 'Agri Lakshya',
  tagline: 'ICAR ASRB Technical (T-3 & T-4) Preliminary Examination Portal',
  whatsappUrl: 'https://whatsapp.com',
  telegramUrl: 'https://t.me',
  youtubeUrl: 'https://youtube.com',
  instagramUrl: 'https://www.instagram.com/agrilakshya/',
  facebookUrl: 'https://facebook.com',
  contactEmail: 'agrilakshya02@gmail.com',
  announcementText:
    'ICAR T-3 & T-4 Prelims Free CBT Mock Tests are live. Full 100-question bilingual paper with official -0.25 negative marking.',
  paymentsEnabled: false,
  upiId: '',
  upiPayeeName: 'Agri Lakshya Coaching',
  razorpayLink: '',
  paymentInstructions:
    'Pay via UPI / QR or Payment Link, then enter your 12-digit UTR / Transaction ID below for instant admin verification.',
};
