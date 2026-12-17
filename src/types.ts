export type SubjectCode = string;

export type ExamStage = 'PRELIMS' | 'MAINS' | 'GENERAL';
export type TestFormat = 'FULL_LENGTH' | 'SECTIONAL';
export type SubjectFilter = string;
export type AccessType = 'free' | 'paid';
export type ExamLanguage = 'en' | 'hi';
export type MaterialType = 'NOTES' | 'BOOK' | 'PYQ' | 'SYLLABUS';
export type JobType = 'GOVT' | 'PRIVATE';
export type BlogCategory = 'VACANCY' | 'SYLLABUS' | 'PREPARATION' | 'AGRI_NEWS' | 'RESULT';

export interface MockTest {
  id: string;
  title: string;
  titleHi: string;
  subtitle: string;
  examTarget: string;
  examStage: ExamStage;
  testFormat: TestFormat;
  subjectFilter: SubjectFilter;
  sections: string[];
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

export interface StudyMaterial {
  id: string;
  title: string;
  titleHi: string;
  description: string;
  materialType: MaterialType;
  examCategory: string;
  subjectName: string;
  accessType: AccessType;
  priceInr: number;
  isPublished: boolean;
  orderIndex: number;
  resourceUrl?: string;
  createdBy?: string;
}

export type JobCategory =
  | 'STATE_DEPT'
  | 'FELLOWSHIP'
  | 'KVK_SAU'
  | 'BANKING_PSU'
  | 'WALK_IN'
  | 'ADMIT_RESULT'
  | 'PRIVATE_SEED'
  | 'PRIVATE_FERTILIZER'
  | 'PRIVATE_AGRITECH'
  | 'PRIVATE_DAIRY'
  | 'PRIVATE_FINANCE';

export interface JobPosting {
  id: string;
  title: string;
  organization: string;
  jobType: JobType;
  jobCategory: JobCategory;
  state: string;
  vacancies: string;
  location: string;
  qualification: string;
  salary: string;
  lastDate: string;
  description: string;
  applyUrl: string;
  isPublished: boolean;
  source?: 'starter' | 'cloud';
  createdBy?: string;
  createdAtMs?: number;
}

export interface BlogPost {
  id: string;
  title: string;
  titleHi: string;
  category: BlogCategory;
  examTag: string;
  level: string;
  eligibility: string;
  syllabusSummary: string;
  content: string;
  resourceUrl: string;
  publishDate: string;
  isPublished: boolean;
  source?: 'starter' | 'cloud';
  createdBy?: string;
  createdAtMs?: number;
}

export interface PortalConfig {
  instituteName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  examCategories: string[];
  requireLoginForTests: boolean;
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

export interface TestRankEntry {
  id: string;
  userId: string;
  studentName: string;
  testId: string;
  testTitle: string;
  score: number;
  maxMarks: number;
  accuracyPercent: number;
  timeSpentSeconds: number;
  updatedAtMs: number;
}

export type DailyItemType = 'QUIZ' | 'CURRENT_AFFAIRS';

export interface DailyQuizItem {
  id: string;
  itemType: DailyItemType;
  subject: string;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  optionsEn: [string, string, string, string];
  optionsHi: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  publishDate: string;
  isPublished: boolean;
  source?: 'starter' | 'cloud';
  createdBy?: string;
}

export interface BookmarkedQuestion {
  id: string;
  testTitle: string;
  subject: string;
  topic: string;
  questionEn: string;
  questionHi: string;
  optionsEn: [string, string, string, string];
  optionsHi: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationEn: string;
  explanationHi: string;
  savedAtMs: number;
}

export interface QuestionReport {
  id: string;
  reporterId: string;
  reporterName: string;
  testId: string;
  testTitle: string;
  questionId: string;
  questionText: string;
  issueNote: string;
  status: 'open' | 'resolved';
  createdAtMs: number;
}

export type PaletteStatus =
  | 'not_visited'
  | 'not_answered'
  | 'answered'
  | 'marked'
  | 'answered_marked';

export const SUBJECT_LABELS: Record<string, { en: string; hi: string; short: string }> = {
  GK: { en: 'General Knowledge', hi: 'सामान्य ज्ञान', short: 'GK' },
  ENGLISH: { en: 'General English', hi: 'सामान्य अंग्रेज़ी', short: 'English' },
  QUANT: { en: 'Quantitative Aptitude', hi: 'संख्यात्मक अभियोग्यता', short: 'Quant' },
  AGRICULTURE: { en: 'General Agriculture', hi: 'सामान्य कृषि', short: 'Agriculture' },
  SCIENCE: { en: 'General Science', hi: 'सामान्य विज्ञान', short: 'Science' },
  SOCIAL_SCIENCE: { en: 'Social Science', hi: 'सामाजिक विज्ञान', short: 'Social Sci.' },
};

export function getSubjectLabel(code: string): { en: string; hi: string; short: string } {
  const known = SUBJECT_LABELS[code];
  if (known) return known;
  const clean = code.replace(/_/g, ' ').trim() || 'General';
  return { en: clean, hi: clean, short: clean };
}

export const EXAM_STAGE_LABELS: Record<ExamStage, string> = {
  PRELIMS: 'Prelims Exam',
  MAINS: 'Mains Exam',
  GENERAL: 'Combined / Other',
};

export const MATERIAL_TYPE_LABELS: Record<MaterialType, string> = {
  NOTES: 'Study Notes',
  BOOK: 'E-Book / PDF',
  PYQ: 'Previous Year Paper',
  SYLLABUS: 'Syllabus PDF',
};

export const BLOG_CATEGORY_LABELS: Record<BlogCategory, string> = {
  VACANCY: 'Vacancy Alert',
  SYLLABUS: 'Exam Syllabus',
  PREPARATION: 'Preparation Strategy',
  AGRI_NEWS: 'Agri Updates & Schemes',
  RESULT: 'Admit Card / Result',
};

export const JOB_CATEGORY_LABELS: Record<JobCategory, string> = {
  STATE_DEPT: 'Govt & State Dept (ADO/AO)',
  FELLOWSHIP: 'ICAR / JRF / SRF / YP',
  KVK_SAU: 'KVK & University (SAU)',
  BANKING_PSU: 'Banking & PSU (AFO/NABARD)',
  WALK_IN: 'Walk-In Interviews',
  ADMIT_RESULT: 'Admit Card & Results',
  PRIVATE_SEED: 'Private: Seeds & Genetics',
  PRIVATE_FERTILIZER: 'Private: Fertilizer & Crop Care',
  PRIVATE_AGRITECH: 'Private: Agritech & Sales',
  PRIVATE_DAIRY: 'Private: Dairy, Poultry & Food',
  PRIVATE_FINANCE: 'Private: Agri-Finance & Microfinance',
};

export const GOVT_JOB_CATEGORIES: JobCategory[] = [
  'STATE_DEPT',
  'FELLOWSHIP',
  'KVK_SAU',
  'BANKING_PSU',
  'WALK_IN',
  'ADMIT_RESULT',
];

export const PRIVATE_JOB_CATEGORIES: JobCategory[] = [
  'PRIVATE_SEED',
  'PRIVATE_FERTILIZER',
  'PRIVATE_AGRITECH',
  'PRIVATE_DAIRY',
  'PRIVATE_FINANCE',
];

export const INDIAN_AGRI_STATES: string[] = [
  'All India / Central',
  'Uttar Pradesh',
  'Bihar',
  'Madhya Pradesh',
  'Rajasthan',
  'Maharashtra',
  'Punjab',
  'Haryana',
  'Gujarat',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Andhra Pradesh',
  'West Bengal',
  'Odisha',
  'Chhattisgarh',
  'Jharkhand',
  'Uttarakhand',
  'Himachal Pradesh',
  'Assam & North East',
  'Delhi NCR',
  'Jammu & Kashmir',
];

export const ADMIN_EMAIL = 'hariomkumar2425@gmail.com';
export const LOGO_PATH = '/assets/aistudio/WhatsApp_Image_2026-12-17_at_3.59.56_PM_773e8a5e.jpeg';

export const DEFAULT_EXAM_CATEGORIES = [
  'ICAR T-3 & T-4',
  'ICAR Technician T-1',
  'IBPS AFO',
  'State Agriculture Exams',
];

export const DEFAULT_PORTAL_CONFIG: PortalConfig = {
  instituteName: 'Agri Lakshya',
  tagline: 'All-India Agriculture Exams, Mock Tests, Notes & Job Updates',
  heroTitle: 'Agriculture Exam Mock Tests, Notes & Career Platform',
  heroSubtitle:
    'Prepare across ICAR T-3/T-4, IBPS AFO, State Agriculture & Technician exams with Prelims & Mains CBT mock tests, live All-India rank leaderboards, study notes, and Govt & Private job updates.',
  examCategories: DEFAULT_EXAM_CATEGORIES,
  requireLoginForTests: false,
  whatsappUrl: 'https://whatsapp.com',
  telegramUrl: 'https://t.me',
  youtubeUrl: 'https://youtube.com',
  instagramUrl: 'https://www.instagram.com/agrilakshya/',
  facebookUrl: 'https://facebook.com',
  contactEmail: 'agrilakshya02@gmail.com',
  announcementText: '',
  paymentsEnabled: true,
  upiId: '',
  upiPayeeName: 'Agri Lakshya Coaching',
  razorpayLink: '',
  paymentInstructions:
    'Pay via UPI / QR or Razorpay Payment Link, then enter your 12-digit UTR or Razorpay Payment ID below to unlock immediately after verification.',
};
